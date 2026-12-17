"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { OrderCard } from "@/components/admin/order-card";
import { Button, buttonClassName } from "@/components/ui/button";
import type { AdminOrder } from "@/lib/admin/orders";
import { createClient } from "@/lib/supabase/client";
import { de } from "@/messages/de";

const ACKNOWLEDGED_KEY = "mm-admin-acknowledged-orders";
const VOLUME_KEY = "mm-admin-order-alert-volume";
const ALERT_REPEAT_MS = 7_000;
const ALERT_MAX_MS = 120_000;

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

function readAcknowledged() {
  try {
    return new Set<string>(
      JSON.parse(localStorage.getItem(ACKNOWLEDGED_KEY) ?? "[]"),
    );
  } catch {
    return new Set<string>();
  }
}

function scheduleAlertTone(context: AudioContext, volume: number) {
  const sequence = [
    [0, 659.25],
    [0.35, 783.99],
    [0.7, 987.77],
    [1.35, 659.25],
    [1.7, 783.99],
    [2.05, 987.77],
  ] as const;
  const startedAt = context.currentTime + 0.02;
  for (const [offset, frequency] of sequence) {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(frequency, startedAt + offset);
    gain.gain.setValueAtTime(0.0001, startedAt + offset);
    gain.gain.exponentialRampToValueAtTime(
      Math.max(0.0001, volume * 0.75),
      startedAt + offset + 0.025,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, startedAt + offset + 0.28);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(startedAt + offset);
    oscillator.stop(startedAt + offset + 0.3);
  }
}

export function LiveOrderBoard({
  orders,
  locationId,
  showBranch,
  historyHref,
}: {
  orders: AdminOrder[];
  locationId: string | null;
  showBranch: boolean;
  historyHref: string;
}) {
  const router = useRouter();
  const audioContext = useRef<AudioContext | null>(null);
  const wakeLock = useRef<WakeLockSentinel | null>(null);
  const [acknowledged, setAcknowledged] = useState<Set<string>>(new Set());
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [volume, setVolume] = useState(1);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAcknowledged(readAcknowledged());
      const savedVolume = Number(localStorage.getItem(VOLUME_KEY) ?? "1");
      setVolume(
        Number.isFinite(savedVolume)
          ? Math.min(1, Math.max(0, savedVolume))
          : 1,
      );
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const ensureAudioContext = useCallback(() => {
    if (audioContext.current) return audioContext.current;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioContext.current = new AudioContextClass();
    return audioContext.current;
  }, []);

  const playAlert = useCallback(async () => {
    const context = ensureAudioContext();
    if (!context) return false;
    if (context.state === "suspended") {
      try {
        await context.resume();
      } catch {
        return false;
      }
    }
    if (context.state !== "running") return false;
    scheduleAlertTone(context, volume);
    return true;
  }, [ensureAudioContext, volume]);

  const enableSound = async () => {
    const context = ensureAudioContext();
    if (!context) return;
    // Creating/resuming and starting a source in this tap is required by mobile autoplay policies.
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    gain.gain.value = 0.0001;
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.05);
    try {
      await context.resume();
      setSoundEnabled(context.state === "running");
    } catch {
      setSoundEnabled(false);
    }
  };

  const unacknowledged = useMemo(
    () =>
      orders.filter(
        (order) => order.status === "new" && !acknowledged.has(order.id),
      ),
    [acknowledged, orders],
  );
  const unacknowledgedKey = unacknowledged
    .map((order) => order.id)
    .sort()
    .join(":");

  useEffect(() => {
    if (!soundEnabled || !unacknowledgedKey) return;
    const startedAt = Date.now();
    const notify = () => {
      void playAlert();
      if ("vibrate" in navigator) navigator.vibrate([250, 150, 250, 150, 500]);
    };
    notify();
    const repeat = window.setInterval(() => {
      if (Date.now() - startedAt >= ALERT_MAX_MS) {
        window.clearInterval(repeat);
        return;
      }
      notify();
    }, ALERT_REPEAT_MS);
    return () => window.clearInterval(repeat);
  }, [playAlert, soundEnabled, unacknowledgedKey]);

  useEffect(() => {
    const originalTitle = document.title;
    if (unacknowledged.length > 0)
      document.title = `(${unacknowledged.length}) ${de.admin.orders.newOrderTitle}`;
    return () => {
      document.title = originalTitle;
    };
  }, [unacknowledged.length]);

  useEffect(() => {
    const requestWakeLock = async () => {
      if (!soundEnabled || document.visibilityState !== "visible") return;
      if (!("wakeLock" in navigator) || wakeLock.current) return;
      try {
        wakeLock.current = await navigator.wakeLock.request("screen");
        wakeLock.current.addEventListener("release", () => {
          wakeLock.current = null;
        });
      } catch {
        wakeLock.current = null;
      }
    };
    const visibilityChanged = () => {
      if (document.visibilityState === "visible") {
        router.refresh();
        void requestWakeLock();
      }
    };
    void requestWakeLock();
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      document.removeEventListener("visibilitychange", visibilityChanged);
      void wakeLock.current?.release();
      wakeLock.current = null;
    };
  }, [router, soundEnabled]);

  useEffect(() => {
    const supabase = createClient();
    const config = locationId
      ? {
          event: "*" as const,
          schema: "public" as const,
          table: "orders",
          filter: `location_id=eq.${locationId}`,
        }
      : { event: "*" as const, schema: "public" as const, table: "orders" };
    const channel = supabase
      .channel(`admin-orders-${locationId ?? "all"}`)
      .on("postgres_changes", config, () => router.refresh())
      .subscribe((status) => setConnected(status === "SUBSCRIBED"));
    const poll = window.setInterval(() => router.refresh(), 30_000);
    return () => {
      window.clearInterval(poll);
      void supabase.removeChannel(channel);
    };
  }, [locationId, router]);

  const columns = useMemo(
    () => [
      {
        key: "new",
        title: de.admin.orders.columns.new,
        orders: orders.filter((order) =>
          ["pending_payment", "new", "accepted"].includes(order.status),
        ),
      },
      {
        key: "preparing",
        title: de.admin.orders.columns.preparing,
        orders: orders.filter((order) => order.status === "preparing"),
      },
      {
        key: "ready",
        title: de.admin.orders.columns.ready,
        orders: orders.filter((order) => order.status === "ready"),
      },
      {
        key: "delivery",
        title: de.admin.orders.columns.delivery,
        orders: orders.filter(
          (order) =>
            order.type === "delivery" && order.status === "out_for_delivery",
        ),
      },
    ],
    [orders],
  );
  const terminalOrders = orders.filter((order) =>
    ["completed", "cancelled"].includes(order.status),
  );

  const acknowledge = (id: string) => {
    const next = new Set(acknowledged).add(id);
    setAcknowledged(next);
    localStorage.setItem(
      ACKNOWLEDGED_KEY,
      JSON.stringify([...next].slice(-500)),
    );
  };

  return (
    <div className="mt-6">
      <div className="border-charcoal/10 mb-5 grid gap-4 rounded-2xl border bg-white p-4 lg:grid-cols-[auto_1fr_auto] lg:items-center">
        <span
          className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-sm font-bold ${connected ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-950"}`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${connected ? "bg-green-600" : "bg-amber-600"}`}
          />
          {connected ? de.admin.orders.connected : de.admin.orders.reconnecting}
        </span>
        <button
          type="button"
          onClick={() => {
            if (soundEnabled) {
              setSoundEnabled(false);
              navigator.vibrate?.(0);
            } else {
              void enableSound();
            }
          }}
          className={`focus-visible:outline-ember rounded-xl px-4 py-3 text-left font-black focus-visible:outline-2 ${soundEnabled ? "bg-green-100 text-green-900" : "bg-ember text-white"}`}
        >
          {soundEnabled
            ? de.admin.orders.soundOn
            : de.admin.orders.soundOffAction}
        </button>
        <div className="flex flex-wrap items-center gap-3">
          <Button
            size="sm"
            variant="secondary"
            disabled={!soundEnabled}
            onClick={() => void playAlert()}
          >
            {de.admin.orders.testSound}
          </Button>
          <label className="grid min-w-40 gap-1 text-xs font-black">
            {de.admin.orders.volume}: {Math.round(volume * 100)}%
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={(event) => {
                const next = Number(event.target.value);
                setVolume(next);
                localStorage.setItem(VOLUME_KEY, String(next));
              }}
              className="accent-ember w-full"
            />
          </label>
        </div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-4">
        {columns.map((column) => (
          <section
            key={column.key}
            className="bg-charcoal/[0.04] min-w-0 rounded-3xl p-3"
            aria-labelledby={`column-${column.key}`}
          >
            <h2
              id={`column-${column.key}`}
              className="font-display px-2 py-2 text-2xl"
            >
              {column.title}{" "}
              <span className="text-base">({column.orders.length})</span>
            </h2>
            <div className="grid gap-3">
              {column.orders.length === 0 && (
                <p className="text-charcoal/50 px-2 py-8 text-center text-sm">
                  {de.admin.orders.empty}
                </p>
              )}
              {column.orders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  showBranch={showBranch}
                  highlighted={
                    order.status === "new" && !acknowledged.has(order.id)
                  }
                  onAcknowledge={() => acknowledge(order.id)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <details className="border-charcoal/10 mt-6 rounded-3xl border bg-white p-4">
        <summary className="focus-visible:outline-ember cursor-pointer rounded-xl font-black focus-visible:outline-2">
          {de.admin.orders.todayFinished} ({terminalOrders.length})
        </summary>
        <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {terminalOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              showBranch={showBranch}
              highlighted={false}
              onAcknowledge={() => undefined}
            />
          ))}
          {terminalOrders.length === 0 && (
            <p className="text-charcoal/55 text-sm">
              {de.admin.orders.noFinishedToday}
            </p>
          )}
        </div>
        <Link
          href={historyHref}
          className={buttonClassName({
            variant: "secondary",
            size: "sm",
            className: "mt-4",
          })}
        >
          {de.admin.orders.showAll}
        </Link>
      </details>
    </div>
  );
}

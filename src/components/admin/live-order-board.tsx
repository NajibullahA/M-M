"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { OrderCard } from "@/components/admin/order-card";
import { Button } from "@/components/ui/button";
import type { AdminOrder } from "@/lib/admin/orders";
import { createClient } from "@/lib/supabase/client";
import { de } from "@/messages/de";

const ACKNOWLEDGED_KEY = "mm-admin-acknowledged-orders";
const SOUND_KEY = "mm-admin-order-sound";

function readAcknowledged() {
  try {
    return new Set<string>(
      JSON.parse(localStorage.getItem(ACKNOWLEDGED_KEY) ?? "[]"),
    );
  } catch {
    return new Set<string>();
  }
}

function beep() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  const context = new AudioContextClass();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.18, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.45);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.45);
  oscillator.addEventListener("ended", () => void context.close());
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

export function LiveOrderBoard({
  orders,
  locationId,
  showBranch,
}: {
  orders: AdminOrder[];
  locationId: string | null;
  showBranch: boolean;
}) {
  const router = useRouter();
  const initialIds = useRef(new Set(orders.map((order) => order.id)));
  const [acknowledged, setAcknowledged] = useState<Set<string>>(new Set());
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setAcknowledged(readAcknowledged());
      setSoundEnabled(localStorage.getItem(SOUND_KEY) === "enabled");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const newOrders = orders.filter(
      (order) => order.status === "new" && !initialIds.current.has(order.id),
    );
    if (newOrders.length > 0 && soundEnabled) beep();
    for (const order of orders) initialIds.current.add(order.id);
  }, [orders, soundEnabled]);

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
        key: "done",
        title: de.admin.orders.columns.done,
        orders: orders.filter((order) =>
          ["out_for_delivery", "completed"].includes(order.status),
        ),
      },
    ],
    [orders],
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
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span
          className={`inline-flex items-center gap-2 rounded-full px-3 py-2 text-sm font-bold ${connected ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-950"}`}
        >
          <span
            className={`h-2.5 w-2.5 rounded-full ${connected ? "bg-green-600" : "bg-amber-600"}`}
          />
          {connected ? de.admin.orders.connected : de.admin.orders.reconnecting}
        </span>
        <Button
          size="sm"
          variant="secondary"
          disabled={soundEnabled}
          onClick={() => {
            beep();
            localStorage.setItem(SOUND_KEY, "enabled");
            setSoundEnabled(true);
          }}
        >
          {soundEnabled
            ? de.admin.orders.soundEnabled
            : de.admin.orders.enableSound}
        </Button>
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
    </div>
  );
}

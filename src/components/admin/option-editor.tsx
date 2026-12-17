"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  copyOptionGroupAction,
  deleteOptionAction,
  deleteOptionGroupAction,
  saveOptionAction,
  saveOptionGroupAction,
} from "@/actions/admin-options";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { euroInputValue } from "@/lib/admin/money";
import {
  optionGroupInputSchema,
  optionInputSchema,
} from "@/lib/admin/menu-schema";
import { de } from "@/messages/de";

type Option = {
  id: string;
  name: string;
  price_delta_cents: number;
  deposit_cents: number;
  is_available: boolean;
  is_default: boolean;
  sort_order: number;
};

type Group = {
  id: string;
  name: string;
  min_select: number;
  max_select: number;
  required_if_option_id: string | null;
  sort_order: number;
  options: Option[];
};

export function OptionEditor({
  itemId,
  groups,
  itemChoices,
}: {
  itemId: string;
  groups: Group[];
  itemChoices: Array<{ id: string; name: string; item_number: string | null }>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const allOptions = groups.flatMap((group) =>
    group.options.map((option) => ({ ...option, groupName: group.name })),
  );

  function run(action: () => Promise<{ ok: boolean; message?: string }>) {
    startTransition(async () => {
      const result = await action();
      setMessage(
        result.ok ? null : (result.message ?? de.admin.menu.errors.failed),
      );
      if (result.ok) router.refresh();
    });
  }

  function groupForm(group: Group | null) {
    return (
      <form
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const input = {
            itemId,
            groupId: group?.id ?? null,
            name: data.get("name"),
            minSelect: Number(data.get("min")),
            maxSelect: Number(data.get("max")),
            requiredIfOptionId: String(data.get("condition") ?? "") || null,
          };
          const parsed = optionGroupInputSchema.safeParse(input);
          if (!parsed.success) {
            setMessage(
              parsed.error.issues[0]?.message ?? de.admin.menu.errors.invalid,
            );
            const first = parsed.error.issues[0]?.path[0];
            const field =
              first === "minSelect"
                ? "min"
                : first === "maxSelect"
                  ? "max"
                  : first === "requiredIfOptionId"
                    ? "condition"
                    : String(first ?? "name");
            event.currentTarget
              .querySelector<HTMLElement>(`[name="${field}"]`)
              ?.focus();
            return;
          }
          run(() => saveOptionGroupAction(parsed.data));
        }}
      >
        <label className="grid gap-1 text-sm font-bold sm:col-span-2">
          {de.admin.menu.groups.name}
          <input
            name="name"
            defaultValue={group?.name ?? ""}
            required
            maxLength={120}
            className="border-charcoal/15 min-h-11 rounded-xl border-2 px-3"
          />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          {de.admin.menu.groups.minimum}
          <input
            name="min"
            type="number"
            min={0}
            max={99}
            defaultValue={group?.min_select ?? 0}
            required
            className="border-charcoal/15 min-h-11 rounded-xl border-2 px-3"
          />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          {de.admin.menu.groups.maximum}
          <input
            name="max"
            type="number"
            min={1}
            max={99}
            defaultValue={group?.max_select ?? 1}
            required
            maxLength={120}
            className="border-charcoal/15 min-h-11 rounded-xl border-2 px-3"
          />
        </label>
        <label className="grid gap-1 text-sm font-bold sm:col-span-2">
          {de.admin.menu.groups.condition}
          <select
            name="condition"
            defaultValue={group?.required_if_option_id ?? ""}
            className="border-charcoal/15 min-h-11 rounded-xl border-2 bg-white px-3"
          >
            <option value="">{de.admin.menu.groups.always}</option>
            {allOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.groupName}: {option.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" size="sm" className="w-fit" disabled={pending}>
          {de.admin.menu.groups.save}
        </Button>
      </form>
    );
  }

  function optionForm(groupId: string, option: Option | null) {
    return (
      <form
        className="border-charcoal/10 grid gap-3 rounded-xl border p-3 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const input = {
            groupId,
            optionId: option?.id ?? null,
            name: data.get("name"),
            price: data.get("price"),
            deposit: data.get("deposit"),
            isAvailable: data.get("available") === "on",
            isDefault: data.get("default") === "on",
          };
          const parsed = optionInputSchema.safeParse(input);
          if (!parsed.success) {
            setMessage(
              parsed.error.issues[0]?.message ?? de.admin.menu.errors.invalid,
            );
            const first = String(parsed.error.issues[0]?.path[0] ?? "name");
            event.currentTarget
              .querySelector<HTMLElement>(`[name="${first}"]`)
              ?.focus();
            return;
          }
          run(() => saveOptionAction(parsed.data));
        }}
      >
        <label className="grid gap-1 text-sm font-bold sm:col-span-2">
          {de.admin.menu.groups.optionName}
          <input
            name="name"
            defaultValue={option?.name ?? ""}
            required
            className="border-charcoal/15 min-h-10 rounded-xl border-2 px-3"
          />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          {de.admin.menu.groups.priceDelta}
          <input
            name="price"
            defaultValue={euroInputValue(option?.price_delta_cents ?? 0)}
            required
            className="border-charcoal/15 min-h-10 rounded-xl border-2 px-3"
          />
        </label>
        <label className="grid gap-1 text-sm font-bold">
          {de.admin.menu.groups.deposit}
          <input
            name="deposit"
            defaultValue={euroInputValue(option?.deposit_cents ?? 0)}
            required
            className="border-charcoal/15 min-h-10 rounded-xl border-2 px-3"
          />
        </label>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            name="available"
            defaultChecked={option?.is_available ?? true}
            className="accent-ember"
          />
          {de.admin.menu.groups.available}
        </label>
        <label className="flex items-center gap-2 text-sm font-bold">
          <input
            type="checkbox"
            name="default"
            defaultChecked={option?.is_default ?? false}
            className="accent-ember"
          />
          {de.admin.menu.groups.default}
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <Button
            type="submit"
            size="sm"
            variant="secondary"
            disabled={pending}
          >
            {de.admin.menu.groups.saveOption}
          </Button>
          {option && (
            <Button
              type="button"
              size="sm"
              variant="danger"
              disabled={pending}
              onClick={() => run(() => deleteOptionAction(option.id))}
            >
              {de.admin.menu.groups.deleteOption}
            </Button>
          )}
        </div>
      </form>
    );
  }

  return (
    <Card>
      <h2 className="font-display text-3xl">{de.admin.menu.groups.title}</h2>
      {message && (
        <p role="alert" className="text-ember-dark mt-3 text-sm font-bold">
          {message}
        </p>
      )}
      <details className="bg-cream mt-5 rounded-2xl p-4">
        <summary className="cursor-pointer font-black">
          {de.admin.menu.groups.add}
        </summary>
        <div className="mt-4">{groupForm(null)}</div>
      </details>
      <div className="mt-5 grid gap-5">
        {groups.map((group) => (
          <section
            key={group.id}
            className="border-charcoal/10 rounded-2xl border p-4"
          >
            {groupForm(group)}
            <div className="mt-5">
              <h3 className="font-black">{de.admin.menu.groups.options}</h3>
              <div className="mt-3 grid gap-3 lg:grid-cols-2">
                {group.options.map((option) => (
                  <div key={option.id}>{optionForm(group.id, option)}</div>
                ))}
                <details className="bg-cream rounded-xl p-3">
                  <summary className="cursor-pointer text-sm font-black">
                    {de.admin.menu.groups.addOption}
                  </summary>
                  <div className="mt-3">{optionForm(group.id, null)}</div>
                </details>
              </div>
            </div>
            <details className="bg-cream mt-5 rounded-xl p-3">
              <summary className="cursor-pointer text-sm font-black">
                {de.admin.menu.groups.copy}
              </summary>
              <form
                className="mt-3 grid gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  const targetItemIds = new FormData(
                    event.currentTarget,
                  ).getAll("targets");
                  run(() =>
                    copyOptionGroupAction({
                      sourceGroupId: group.id,
                      targetItemIds,
                    }),
                  );
                }}
              >
                {itemChoices
                  .filter(({ id }) => id !== itemId)
                  .map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-2 text-sm"
                    >
                      <input
                        type="checkbox"
                        name="targets"
                        value={item.id}
                        className="accent-ember"
                      />
                      {item.item_number ? `${item.item_number} · ` : ""}
                      {item.name}
                    </label>
                  ))}
                <Button
                  type="submit"
                  size="sm"
                  className="mt-2 w-fit"
                  disabled={pending}
                >
                  {de.admin.menu.groups.copySubmit}
                </Button>
              </form>
            </details>
            <Button
              type="button"
              variant="danger"
              className="mt-4"
              disabled={pending}
              onClick={() => {
                if (window.confirm(de.admin.menu.groups.deleteConfirm))
                  run(() => deleteOptionGroupAction(group.id));
              }}
            >
              {de.admin.menu.groups.delete}
            </Button>
          </section>
        ))}
      </div>
    </Card>
  );
}

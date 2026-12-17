"use client";

import Link from "next/link";
import { useActionState, useState } from "react";

import {
  createBranchAction,
  updateBranchAction,
} from "@/actions/admin-locations";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  initialAdminActionState,
  parseBranchFormData,
  type BranchEditorValue,
} from "@/lib/admin/branch-schema";
import { de } from "@/messages/de";
import { formatPhone } from "@/lib/phone";

const weekdays = [1, 2, 3, 4, 5, 6, 0] as const;

function fieldError(
  errors: Record<string, string[]> | undefined,
  field: string,
) {
  return errors?.[field]?.[0];
}

function Toggle({
  name,
  label,
  defaultChecked,
}: {
  name: string;
  label: string;
  defaultChecked: boolean;
}) {
  return (
    <label className="border-charcoal/10 flex min-h-12 items-center gap-3 rounded-xl border bg-white px-4 text-sm font-bold">
      <input
        type="checkbox"
        name={name}
        defaultChecked={defaultChecked}
        className="accent-ember size-4"
      />
      {label}
    </label>
  );
}

export function BranchForm({
  value,
  copyChoices,
}: {
  value: BranchEditorValue;
  copyChoices: Array<{ id: string; name: string }>;
}) {
  const action = value.id
    ? updateBranchAction.bind(null, value.id)
    : createBranchAction;
  const [state, formAction, pending] = useActionState(
    action,
    initialAdminActionState,
  );
  const [hours, setHours] = useState(value.openingHours);
  const [clientErrors, setClientErrors] = useState<Record<string, string[]>>(
    {},
  );
  const errorFor = (field: string) =>
    fieldError(clientErrors, field) ?? fieldError(state.fieldErrors, field);

  return (
    <form
      action={formAction}
      noValidate
      className="grid gap-6"
      onSubmit={(event) => {
        const parsed = parseBranchFormData(new FormData(event.currentTarget));
        if (parsed.success) return setClientErrors({});
        event.preventDefault();
        const next = parsed.error.flatten().fieldErrors;
        setClientErrors(next);
        const first = Object.keys(next)[0];
        event.currentTarget
          .querySelector<HTMLElement>(`[name="${first}"]`)
          ?.focus();
      }}
    >
      <input type="hidden" name="openingHours" value={JSON.stringify(hours)} />
      {state.message && (
        <p
          role="alert"
          className="bg-ember/10 text-ember-dark rounded-xl p-4 text-sm font-bold"
        >
          {state.message}
        </p>
      )}

      <Card>
        <h2 className="font-display text-3xl">{de.admin.locations.basic}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Input
            name="name"
            label={de.admin.locations.name}
            defaultValue={value.name}
            required
            error={errorFor("name")}
          />
          <Input
            name="slug"
            label={de.admin.locations.slug}
            defaultValue={value.slug}
            pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
            required
            error={errorFor("slug")}
          />
          <Input
            name="addressLine1"
            label={de.admin.locations.addressLine1}
            defaultValue={value.addressLine1}
            required
            error={errorFor("addressLine1")}
          />
          <Input
            name="addressLine2"
            label={de.admin.locations.addressLine2}
            defaultValue={value.addressLine2 ?? ""}
            error={errorFor("addressLine2")}
          />
          <Input
            name="postalCode"
            inputMode="numeric"
            pattern="[0-9]{5}"
            label={de.admin.locations.postalCode}
            defaultValue={value.postalCode}
            required
            error={errorFor("postalCode")}
          />
          <Input
            name="city"
            label={de.admin.locations.city}
            defaultValue={value.city}
            required
            error={errorFor("city")}
          />
          <Input
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            label={de.admin.locations.phone}
            defaultValue={value.phone ? formatPhone(value.phone) : ""}
            error={errorFor("phone")}
          />
          <Input
            name="email"
            type="email"
            label={de.admin.locations.email}
            defaultValue={value.email ?? ""}
            error={errorFor("email")}
          />
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Toggle
            name="isActive"
            label={de.admin.locations.visible}
            defaultChecked={value.isActive}
          />
          <Toggle
            name="halal"
            label={de.admin.locations.halal}
            defaultChecked={value.halal}
          />
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-3xl">{de.admin.locations.service}</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <Toggle
            name="pickupEnabled"
            label={de.admin.locations.pickup}
            defaultChecked={value.pickupEnabled}
          />
          <Toggle
            name="deliveryEnabled"
            label={de.admin.locations.delivery}
            defaultChecked={value.deliveryEnabled}
          />
          <Toggle
            name="paused"
            label={de.admin.locations.pauseOrders}
            defaultChecked={value.paused}
          />
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Input
            name="deliveryFeeCents"
            type="number"
            min={0}
            step={1}
            label={de.admin.locations.deliveryFee}
            defaultValue={value.deliveryFeeCents}
            required
            error={errorFor("deliveryFeeCents")}
          />
          <Input
            name="minOrderCents"
            type="number"
            min={0}
            step={1}
            label={de.admin.locations.minimumOrder}
            defaultValue={value.minOrderCents}
            required
            error={errorFor("minOrderCents")}
          />
          <Input
            name="estimatedPrepMinutes"
            type="number"
            min={1}
            step={1}
            label={de.admin.locations.prepMinutes}
            defaultValue={value.estimatedPrepMinutes}
            required
            error={errorFor("estimatedPrepMinutes")}
          />
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-3xl">{de.admin.locations.hours}</h2>
        <div className="mt-5 grid gap-5">
          {weekdays.map((weekday) => {
            const ranges = hours
              .map((range, index) => ({ ...range, index }))
              .filter((range) => range.weekday === weekday);
            return (
              <fieldset
                key={weekday}
                className="border-charcoal/10 border-b pb-5"
              >
                <legend className="font-black">
                  {de.ordering.hours.days[weekday]}
                </legend>
                <div className="mt-3 grid gap-3">
                  {ranges.length === 0 && (
                    <p className="text-charcoal/50 text-sm">
                      {de.admin.locations.dayClosed}
                    </p>
                  )}
                  {ranges.map((range) => (
                    <div
                      key={range.index}
                      className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]"
                    >
                      <Input
                        type="time"
                        label={de.admin.locations.open}
                        value={range.openTime}
                        onChange={(event) =>
                          setHours((current) =>
                            current.map((entry, index) =>
                              index === range.index
                                ? { ...entry, openTime: event.target.value }
                                : entry,
                            ),
                          )
                        }
                      />
                      <Input
                        type="time"
                        label={de.admin.locations.close}
                        value={range.closeTime}
                        onChange={(event) =>
                          setHours((current) =>
                            current.map((entry, index) =>
                              index === range.index
                                ? { ...entry, closeTime: event.target.value }
                                : entry,
                            ),
                          )
                        }
                      />
                      <Button
                        variant="ghost"
                        onClick={() =>
                          setHours((current) =>
                            current.filter((_, index) => index !== range.index),
                          )
                        }
                      >
                        {de.admin.locations.removeRange}
                      </Button>
                    </div>
                  ))}
                  <Button
                    variant="secondary"
                    size="sm"
                    className="w-fit"
                    onClick={() =>
                      setHours((current) => [
                        ...current,
                        { weekday, openTime: "16:00", closeTime: "22:00" },
                      ])
                    }
                  >
                    {de.admin.locations.addRange}
                  </Button>
                </div>
              </fieldset>
            );
          })}
        </div>
      </Card>

      <Card>
        <h2 className="font-display text-3xl">{de.admin.locations.zones}</h2>
        <label className="mt-5 grid gap-2 text-sm font-bold">
          {de.admin.locations.postalCodes}
          <textarea
            name="postalCodes"
            defaultValue={value.postalCodes.join("\n")}
            className="border-charcoal/20 min-h-36 rounded-xl border-2 bg-white p-4 font-mono"
            aria-invalid={Boolean(errorFor("postalCodes"))}
            aria-describedby={
              errorFor("postalCodes") ? "postal-codes-error" : undefined
            }
          />
          {errorFor("postalCodes") && (
            <span
              id="postal-codes-error"
              className="text-ember-dark font-normal"
            >
              {errorFor("postalCodes")}
            </span>
          )}
          <span className="text-charcoal/55 font-normal">
            {de.admin.locations.postalCodesHint}
          </span>
        </label>
      </Card>

      {!value.id && (
        <Card>
          <label className="grid gap-2 text-sm font-bold">
            {de.admin.locations.copyMenu}
            <select
              name="copyFromLocationId"
              className="border-charcoal/20 min-h-12 rounded-xl border-2 bg-white px-4"
            >
              <option value="">{de.admin.locations.copyNone}</option>
              {copyChoices.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.name}
                </option>
              ))}
            </select>
          </label>
        </Card>
      )}

      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? de.admin.locations.saving : de.admin.locations.save}
        </Button>
        <Link
          href="/admin/filialen"
          className={buttonClassName({ variant: "secondary", size: "lg" })}
        >
          {de.admin.locations.back}
        </Link>
      </div>
    </form>
  );
}

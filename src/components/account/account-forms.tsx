"use client";

import { useActionState, useState, useTransition } from "react";

import {
  deleteAccountAction,
  deleteAddressAction,
  linkGuestOrdersAction,
  saveAddressAction,
  setDefaultAddressAction,
  updateProfileAction,
} from "@/actions/account";
import { Button, buttonClassName } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { addressSchema, profileSchema } from "@/lib/account/schemas";
import {
  initialAccountActionState,
  type AccountActionState,
} from "@/lib/account/action-state";
import { formatPhone } from "@/lib/phone";
import { de } from "@/messages/de";

type Address = {
  id: string;
  label: string;
  full_name: string;
  address_line1: string;
  address_line2: string | null;
  postal_code: string;
  city: string;
  is_default: boolean;
};

function StateMessage({
  state,
  success,
}: {
  state: AccountActionState;
  success: string;
}) {
  if (state.status === "idle") return null;
  const error = state.error
    ? de.auth.account.errors[state.error]
    : de.auth.account.errors.failed;
  return (
    <p
      role={state.status === "error" ? "alert" : "status"}
      className={
        state.status === "success"
          ? "bg-leaf/10 text-leaf rounded-xl p-3 text-sm font-bold"
          : "bg-ember/10 text-ember-dark rounded-xl p-3 text-sm font-bold"
      }
    >
      {state.status === "success" ? success : error}
    </p>
  );
}

export function ProfileForm({
  fullName,
  phone,
}: {
  fullName: string;
  phone: string;
}) {
  const [state, action, pending] = useActionState(
    updateProfileAction,
    initialAccountActionState,
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  return (
    <Card>
      <h2 className="font-display text-3xl">{de.auth.account.profile.title}</h2>
      <form
        action={action}
        noValidate
        className="mt-5 grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          const parsed = profileSchema.safeParse(
            Object.fromEntries(new FormData(event.currentTarget)),
          );
          if (parsed.success) return setErrors({});
          event.preventDefault();
          const next = parsed.error.flatten().fieldErrors;
          setErrors(next);
          const first = Object.keys(next)[0];
          event.currentTarget
            .querySelector<HTMLElement>(`[name="${first}"]`)
            ?.focus();
        }}
      >
        <Input
          name="fullName"
          label={de.auth.account.profile.name}
          defaultValue={fullName}
          required
          error={errors.fullName?.[0]}
        />
        <Input
          name="phone"
          label={de.auth.account.profile.phone}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          defaultValue={formatPhone(phone)}
          required
          error={errors.phone?.[0]}
        />
        <div className="sm:col-span-2">
          <StateMessage state={state} success={de.auth.account.profile.saved} />
        </div>
        <Button type="submit" disabled={pending}>
          {de.auth.account.profile.save}
        </Button>
      </form>
    </Card>
  );
}

function AddressFields({
  address,
  errors = {},
}: {
  address?: Address;
  errors?: Record<string, string[]>;
}) {
  return (
    <>
      <input type="hidden" name="id" value={address?.id ?? ""} />
      <Input
        name="label"
        label={de.auth.account.addresses.label}
        placeholder={de.auth.account.addresses.labelPlaceholder}
        defaultValue={address?.label}
        required
        error={errors.label?.[0]}
      />
      <Input
        name="fullName"
        label={de.auth.account.addresses.recipient}
        autoComplete="name"
        defaultValue={address?.full_name}
        required
        error={errors.fullName?.[0]}
      />
      <Input
        name="addressLine1"
        label={de.auth.account.addresses.address1}
        autoComplete="address-line1"
        defaultValue={address?.address_line1}
        required
        error={errors.addressLine1?.[0]}
      />
      <Input
        name="addressLine2"
        label={de.auth.account.addresses.address2}
        autoComplete="address-line2"
        defaultValue={address?.address_line2 ?? ""}
        error={errors.addressLine2?.[0]}
      />
      <Input
        name="postalCode"
        label={de.auth.account.addresses.postalCode}
        autoComplete="postal-code"
        inputMode="numeric"
        pattern="[0-9]{5}"
        defaultValue={address?.postal_code}
        required
        error={errors.postalCode?.[0]}
      />
      <Input
        name="city"
        label={de.auth.account.addresses.city}
        autoComplete="address-level2"
        defaultValue={address?.city}
        required
        error={errors.city?.[0]}
      />
      <label className="flex items-center gap-3 text-sm font-bold">
        <input
          type="checkbox"
          name="isDefault"
          defaultChecked={address?.is_default}
          className="accent-ember size-5"
        />
        {de.auth.account.addresses.default}
      </label>
    </>
  );
}

function AddressEditor({ address }: { address?: Address }) {
  const [state, action, pending] = useActionState(
    saveAddressAction,
    initialAccountActionState,
  );
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  return (
    <form
      action={action}
      noValidate
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={(event) => {
        const formData = new FormData(event.currentTarget);
        const parsed = addressSchema.safeParse({
          ...Object.fromEntries(formData),
          isDefault: formData.get("isDefault") === "on",
        });
        if (parsed.success) return setErrors({});
        event.preventDefault();
        const next = parsed.error.flatten().fieldErrors;
        setErrors(next);
        const first = Object.keys(next)[0];
        event.currentTarget
          .querySelector<HTMLElement>(`[name="${first}"]`)
          ?.focus();
      }}
    >
      <AddressFields address={address} errors={errors} />
      <div className="sm:col-span-2">
        <StateMessage state={state} success={de.auth.account.addresses.saved} />
      </div>
      <Button type="submit" disabled={pending}>
        {de.auth.account.addresses.save}
      </Button>
    </form>
  );
}

export function AddressManager({ addresses }: { addresses: Address[] }) {
  const [adding, setAdding] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-3xl">
          {de.auth.account.addresses.title}
        </h2>
        <Button size="sm" onClick={() => setAdding((value) => !value)}>
          {de.auth.account.addresses.add}
        </Button>
      </div>
      {adding && (
        <div className="bg-cream mt-5 rounded-2xl p-4">
          <AddressEditor />
        </div>
      )}
      <div className="mt-5 grid gap-4">
        {addresses.length === 0 && (
          <p className="text-charcoal/55">{de.auth.account.addresses.empty}</p>
        )}
        {addresses.map((address) => (
          <article
            key={address.id}
            className="border-charcoal/10 rounded-2xl border p-4"
          >
            <div className="flex flex-wrap justify-between gap-3">
              <div>
                <p className="font-black">
                  {address.label}
                  {address.is_default && (
                    <span className="bg-sun ml-2 rounded-full px-2 py-1 text-xs">
                      {de.auth.account.addresses.default}
                    </span>
                  )}
                </p>
                <p className="text-charcoal/65 mt-1 text-sm">
                  {address.full_name}
                  <br />
                  {address.address_line1}
                  {address.address_line2 ? `, ${address.address_line2}` : ""}
                  <br />
                  {address.postal_code} {address.city}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-2">
                {!address.is_default && (
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={pending}
                    onClick={() =>
                      startTransition(async () => {
                        await setDefaultAddressAction(address.id);
                      })
                    }
                  >
                    {de.auth.account.addresses.makeDefault}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={pending}
                  onClick={() => {
                    if (window.confirm(de.auth.account.addresses.deleteConfirm))
                      startTransition(async () => {
                        await deleteAddressAction(address.id);
                      });
                  }}
                >
                  {de.auth.account.addresses.delete}
                </Button>
              </div>
            </div>
            <details className="mt-3">
              <summary className="cursor-pointer font-bold underline">
                {de.auth.account.addresses.edit}
              </summary>
              <div className="bg-cream mt-3 rounded-2xl p-4">
                <AddressEditor address={address} />
              </div>
            </details>
          </article>
        ))}
      </div>
    </Card>
  );
}

export function GuestOrderLink({ count }: { count: number }) {
  const [state, action, pending] = useActionState(
    linkGuestOrdersAction,
    initialAccountActionState,
  );
  if (count < 1 && state.status !== "success") return null;
  return (
    <Card className="bg-sun/20">
      <h2 className="font-display text-3xl">
        {de.auth.account.guestOrders.title}
      </h2>
      <p className="mt-2">{de.auth.account.guestOrders.description}</p>
      <form action={action} className="mt-4 grid gap-3">
        <StateMessage
          state={state}
          success={de.auth.account.guestOrders.linked}
        />
        {state.status !== "success" && (
          <Button type="submit" disabled={pending}>
            {de.auth.account.guestOrders.link} ({count})
          </Button>
        )}
      </form>
    </Card>
  );
}

export function PrivacyManager() {
  const [state, action, pending] = useActionState(
    deleteAccountAction,
    initialAccountActionState,
  );
  return (
    <Card>
      <h2 className="font-display text-3xl">{de.auth.account.privacy.title}</h2>
      <p className="text-charcoal/65 mt-2">
        {de.auth.account.privacy.description}
      </p>
      <div className="mt-5">
        <a
          href="/account/datenschutz/export"
          className={buttonClassName({ variant: "secondary" })}
        >
          {de.auth.account.privacy.export}
        </a>
        <p className="text-charcoal/50 mt-2 text-sm">
          {de.auth.account.privacy.exportHint}
        </p>
      </div>
      <div className="border-ember/20 mt-7 border-t pt-6">
        <h3 className="text-ember text-xl font-black">
          {de.auth.account.privacy.deleteTitle}
        </h3>
        <p className="text-charcoal/65 mt-2 text-sm">
          {de.auth.account.privacy.deleteDescription}
        </p>
        <form
          action={action}
          onSubmit={(event) => {
            if (!window.confirm(de.auth.account.privacy.deleteConfirm))
              event.preventDefault();
          }}
          className="mt-4 grid max-w-lg gap-3"
        >
          <Input
            name="confirmation"
            label={de.auth.account.privacy.deleteLabel}
            required
          />
          <StateMessage state={state} success="" />
          <Button type="submit" disabled={pending} variant="secondary">
            {de.auth.account.privacy.delete}
          </Button>
        </form>
      </div>
    </Card>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { previewCart } from "@/actions/menu";
import { createOrder } from "@/actions/orders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clearCart, readCart, setCartType, type StoredCart } from "@/lib/cart";
import { formatEuro } from "@/lib/money";
import { formatPhone, phoneHref } from "@/lib/phone";
import { checkoutDetailsSchema } from "@/lib/orders/schemas";
import { de } from "@/messages/de";

type CheckoutLocation = {
  id: string;
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  phone: string | null;
  slots: { value: string; label: string }[];
};

export function CheckoutForm({
  locations,
  user,
}: {
  locations: CheckoutLocation[];
  user: { name: string; email: string; phone: string } | null;
}) {
  const router = useRouter();
  const [cart, setCart] = useState<StoredCart | null>(null);
  const [preview, setPreview] = useState<Extract<
    Awaited<ReturnType<typeof previewCart>>,
    { ok: true }
  > | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [idempotencyKey] = useState(() => crypto.randomUUID());
  const location = useMemo(
    () => locations.find((entry) => entry.id === cart?.locationId),
    [cart?.locationId, locations],
  );

  useEffect(() => {
    queueMicrotask(() => setCart(readCart()));
  }, []);
  useEffect(() => {
    if (!cart) return;
    void previewCart(cart).then((result) => {
      if (result.ok) {
        setPreview(result);
        setError(null);
      } else {
        setPreview(null);
        setError(
          result.code in de.ordering.cart.errors
            ? de.ordering.cart.errors[
                result.code as keyof typeof de.ordering.cart.errors
              ]
            : de.ordering.cart.errors.invalid,
        );
      }
    });
  }, [cart]);

  async function submit(formData: FormData) {
    if (!cart) return;
    const details = {
      type: cart.type,
      guestName: String(formData.get("name") ?? ""),
      guestEmail: String(formData.get("email") ?? ""),
      guestPhone: String(formData.get("phone") ?? ""),
      deliveryAddressLine1: String(formData.get("address1") ?? ""),
      deliveryAddressLine2: String(formData.get("address2") ?? ""),
      postalCode: String(formData.get("postalCode") ?? ""),
      deliveryCity: String(formData.get("city") ?? ""),
      requestedTime: String(formData.get("requestedTime") ?? "") || null,
      notes: String(formData.get("notes") ?? ""),
      legalAccepted: formData.get("legal") === "on",
    };
    const validated = checkoutDetailsSchema.safeParse(details);
    if (!validated.success) {
      const nextErrors = validated.error.flatten().fieldErrors;
      setFieldErrors(nextErrors);
      const first = Object.keys(nextErrors)[0];
      requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>(
            `[name="${first === "guestName" ? "name" : first === "guestEmail" ? "email" : first === "guestPhone" ? "phone" : first === "deliveryAddressLine1" ? "address1" : first === "deliveryCity" ? "city" : first === "legalAccepted" ? "legal" : first}"]`,
          )
          ?.focus(),
      );
      return;
    }
    setFieldErrors({});
    setPending(true);
    setError(null);
    const result = await createOrder({
      ...cart,
      ...validated.data,
      idempotencyKey,
    });
    setPending(false);
    if (!result.ok) {
      setError(
        result.code in de.ordering.checkout.errors
          ? de.ordering.checkout.errors[
              result.code as keyof typeof de.ordering.checkout.errors
            ]
          : de.ordering.checkout.errors.invalid,
      );
      return;
    }
    clearCart();
    const token = result.token
      ? `?token=${encodeURIComponent(result.token)}`
      : "";
    router.push(`/order/${result.id}${token}`);
  }

  if (!cart?.lines.length || !location)
    return (
      <p className="rounded-2xl bg-white p-8 text-center font-bold">
        {de.ordering.cart.empty}
      </p>
    );

  return (
    <form
      action={submit}
      noValidate
      className="grid gap-8 lg:grid-cols-[1fr_22rem]"
    >
      <div className="grid gap-7">
        <section className="rounded-3xl bg-white p-6 sm:p-8">
          <h2 className="font-display text-3xl">
            {user ? de.ordering.checkout.contact : de.ordering.checkout.guest}
          </h2>
          {!user && (
            <p className="text-charcoal/60 mt-2 text-sm">
              <Link className="underline" href="/login">
                {de.nav.account}
              </Link>{" "}
              ·{" "}
              <Link className="underline" href="/register">
                {de.nav.register}
              </Link>
            </p>
          )}
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <Input
              name="name"
              label={de.ordering.checkout.name}
              defaultValue={user?.name}
              required
              error={fieldErrors.guestName?.[0]}
            />
            <Input
              name="email"
              type="email"
              label={de.ordering.checkout.email}
              defaultValue={user?.email}
              required
              autoComplete="email"
              error={fieldErrors.guestEmail?.[0]}
            />
            <Input
              name="phone"
              type="tel"
              label={de.ordering.checkout.phone}
              defaultValue={user?.phone}
              required
              inputMode="tel"
              autoComplete="tel"
              error={fieldErrors.guestPhone?.[0]}
            />
          </div>
        </section>
        <section className="rounded-3xl bg-white p-6 sm:p-8">
          <h2 className="font-display text-3xl">
            {de.ordering.checkout.fulfillment}
          </h2>
          <div className="mt-4 flex gap-2">
            {location.pickupEnabled && (
              <Button
                variant={cart.type === "pickup" ? "primary" : "secondary"}
                onClick={() => {
                  setCartType("pickup");
                  setCart(readCart());
                }}
              >
                {de.ordering.service.pickup}
              </Button>
            )}
            {location.deliveryEnabled && (
              <Button
                variant={cart.type === "delivery" ? "primary" : "secondary"}
                onClick={() => {
                  setCartType("delivery");
                  setCart(readCart());
                }}
              >
                {de.ordering.service.delivery}
              </Button>
            )}
          </div>
          {cart.type === "delivery" ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <Input
                name="address1"
                label={de.ordering.checkout.address1}
                required
                autoComplete="street-address"
                error={fieldErrors.deliveryAddressLine1?.[0]}
              />
              <Input name="address2" label={de.ordering.checkout.address2} />
              <Input
                name="postalCode"
                label={de.ordering.checkout.postalCode}
                required
                inputMode="numeric"
                autoComplete="postal-code"
                error={fieldErrors.postalCode?.[0]}
              />
              <Input
                name="city"
                label={de.ordering.checkout.city}
                defaultValue="Dortmund"
                required
                autoComplete="address-level2"
                error={fieldErrors.deliveryCity?.[0]}
              />
              {location.phone && (
                <p className="text-sm sm:col-span-2">
                  {de.ordering.checkout.deliveryQuestion}{" "}
                  <a
                    className="text-ember font-bold underline"
                    href={phoneHref(location.phone)}
                  >
                    {formatPhone(location.phone)}
                  </a>
                  <span aria-hidden="true"> · </span>
                  <Link
                    className="text-ember font-bold underline"
                    href="/lieferung"
                  >
                    {de.ordering.checkout.deliveryInfo}
                  </Link>
                </p>
              )}
            </div>
          ) : (
            <label className="mt-5 grid gap-2 text-sm font-bold">
              {de.ordering.checkout.pickupTime}
              <select
                name="requestedTime"
                className="border-charcoal/20 min-h-12 rounded-xl border-2 bg-white px-4"
              >
                <option value="">{de.ordering.checkout.asap}</option>
                {location.slots.map((slot) => (
                  <option key={slot.value} value={slot.value}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </section>
        <section className="rounded-3xl bg-white p-6 sm:p-8">
          <label className="grid gap-2 text-sm font-bold">
            {de.ordering.checkout.notes}
            <textarea
              name="notes"
              maxLength={300}
              aria-invalid={Boolean(fieldErrors.notes?.[0])}
              aria-describedby={
                fieldErrors.notes?.[0] ? "checkout-notes-error" : undefined
              }
              className="border-charcoal/20 min-h-28 rounded-xl border-2 p-3"
            />
            {fieldErrors.notes?.[0] && (
              <span
                id="checkout-notes-error"
                className="text-ember-dark text-sm"
              >
                {fieldErrors.notes[0]}
              </span>
            )}
          </label>
          <label className="mt-5 flex items-start gap-3 text-sm">
            <input
              name="legal"
              type="checkbox"
              required
              className="mt-1"
              aria-invalid={Boolean(fieldErrors.legalAccepted?.[0])}
              aria-describedby={
                fieldErrors.legalAccepted?.[0]
                  ? "checkout-legal-error"
                  : undefined
              }
            />
            <span>
              {de.ordering.checkout.legalPrefix}{" "}
              <Link className="underline" href="/agb">
                AGB
              </Link>{" "}
              {de.ordering.checkout.and}{" "}
              <Link className="underline" href="/datenschutz">
                Datenschutz
              </Link>
              .
            </span>
          </label>
          {fieldErrors.legalAccepted?.[0] && (
            <p
              id="checkout-legal-error"
              className="text-ember-dark mt-2 text-sm"
              role="alert"
            >
              {fieldErrors.legalAccepted[0]}
            </p>
          )}
        </section>
      </div>
      <aside className="h-fit rounded-3xl bg-white p-6 lg:sticky lg:top-24">
        <h2 className="font-display text-3xl">
          {de.ordering.checkout.summary}
        </h2>
        {preview && (
          <dl className="mt-5 grid gap-2 text-sm">
            <div className="flex justify-between">
              <dt>{de.ordering.item.subtotal}</dt>
              <dd>{formatEuro(preview.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>{de.ordering.item.deposit}</dt>
              <dd>{formatEuro(preview.depositCents)}</dd>
            </div>
            {cart.type === "delivery" && (
              <div className="flex justify-between">
                <dt>{de.ordering.cart.deliveryFee}</dt>
                <dd>{formatEuro(preview.deliveryFeeCents)}</dd>
              </div>
            )}
            <div className="mt-2 flex justify-between border-t pt-3 text-lg font-black">
              <dt>{de.ordering.cart.total}</dt>
              <dd>{formatEuro(preview.totalCents)}</dd>
            </div>
          </dl>
        )}
        {error && (
          <p role="alert" className="text-ember mt-4 text-sm font-bold">
            {error}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          className="mt-5 w-full"
          disabled={pending || !preview}
        >
          {pending
            ? de.ordering.checkout.submitting
            : de.ordering.checkout.submit}
        </Button>
      </aside>
    </form>
  );
}

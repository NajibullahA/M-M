import { formatEuro } from "../money";
import type { OrderOptionSnapshot } from "../orders/snapshots";
import type { Enums } from "../../types/database.types";

export type OrderEmailEvent = Enums<"order_email_event">;
export type EmailRecipientKind = Enums<"email_recipient_kind">;

export type OrderEmailData = {
  id: string;
  orderNumber: string;
  userId: string | null;
  guestToken: string | null;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  type: Enums<"order_type">;
  deliveryAddress: string | null;
  requestedTime: string | null;
  notes: string | null;
  cancellationReason: string | null;
  subtotalCents: number;
  depositCents: number;
  deliveryFeeCents: number;
  totalCents: number;
  location: {
    name: string;
    address: string;
    phone: string | null;
  };
  items: Array<{
    itemNumber: string | null;
    name: string;
    quantity: number;
    note: string | null;
    lineTotalCents: number;
    lineDepositCents: number;
    options: OrderOptionSnapshot[];
  }>;
};

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function eventCopy(event: OrderEmailEvent, orderNumber: string) {
  switch (event) {
    case "ready":
      return {
        subject: `Bestellung #${orderNumber} ist abholbereit`,
        heading: "Deine Bestellung ist abholbereit",
        intro: "Du kannst deine Bestellung jetzt in der Filiale abholen.",
      };
    case "out_for_delivery":
      return {
        subject: `Bestellung #${orderNumber} ist unterwegs`,
        heading: "Deine Bestellung ist unterwegs",
        intro: "Deine Bestellung wurde an die Lieferung übergeben.",
      };
    case "cancelled":
      return {
        subject: `Bestellung #${orderNumber} wurde storniert`,
        heading: "Deine Bestellung wurde storniert",
        intro: "Leider wurde deine Bestellung storniert.",
      };
    default:
      return {
        subject: `Bestellung #${orderNumber} erhalten`,
        heading: "Vielen Dank für deine Bestellung",
        intro: "Wir haben deine Bestellung erhalten und kümmern uns darum.",
      };
  }
}

function groupedOptions(options: OrderOptionSnapshot[]) {
  const groups = new Map<string, string[]>();
  for (const option of options) {
    const group = option.groupName || "Auswahl";
    groups.set(group, [...(groups.get(group) ?? []), option.name]);
  }
  return [...groups.entries()];
}

function orderLink(order: OrderEmailData, siteUrl: string) {
  if (order.userId || !order.guestToken) return null;
  const url = new URL(`/order/${order.id}`, siteUrl);
  url.searchParams.set("token", order.guestToken);
  return url.toString();
}

export function orderEmailIdempotencyKey(
  orderId: string,
  event: OrderEmailEvent,
  recipientKind: EmailRecipientKind,
) {
  return `order/${orderId}/${event}/${recipientKind}`;
}

export function renderOrderEmail({
  event,
  recipientKind,
  order,
  siteUrl,
}: {
  event: OrderEmailEvent;
  recipientKind: EmailRecipientKind;
  order: OrderEmailData;
  siteUrl: string;
}) {
  const customerCopy = eventCopy(event, order.orderNumber);
  const isBranch = recipientKind === "branch";
  const subject = isBranch
    ? `Neue Bestellung #${order.orderNumber} – ${order.type === "delivery" ? "Lieferung" : "Abholung"}`
    : customerCopy.subject;
  const heading = isBranch ? "Neue Bestellung" : customerCopy.heading;
  const intro = isBranch
    ? "Eine neue Bestellung ist eingegangen."
    : customerCopy.intro;
  const link = orderLink(order, siteUrl);
  const itemRowsHtml = order.items
    .map((item) => {
      const options = groupedOptions(item.options)
        .map(
          ([group, names]) =>
            `<div style="color:#665f59;font-size:13px;margin-top:3px"><strong>${escapeHtml(group)}:</strong> ${escapeHtml(names.join(", "))}</div>`,
        )
        .join("");
      const note = item.note
        ? `<div style="color:#b43b24;font-size:13px;margin-top:4px">Hinweis: ${escapeHtml(item.note)}</div>`
        : "";
      return `<tr><td style="padding:12px 0;border-bottom:1px solid #eee8df;vertical-align:top"><strong>${item.quantity}× ${item.itemNumber ? `${escapeHtml(item.itemNumber)} · ` : ""}${escapeHtml(item.name)}</strong>${options}${note}</td><td style="padding:12px 0;border-bottom:1px solid #eee8df;text-align:right;vertical-align:top;white-space:nowrap">${escapeHtml(formatEuro(item.lineTotalCents))}</td></tr>`;
    })
    .join("");
  const itemRowsText = order.items
    .map((item) => {
      const options = groupedOptions(item.options)
        .map(([group, names]) => `  ${group}: ${names.join(", ")}`)
        .join("\n");
      return `${item.quantity}× ${item.itemNumber ? `${item.itemNumber} · ` : ""}${item.name} — ${formatEuro(item.lineTotalCents)}${options ? `\n${options}` : ""}${item.note ? `\n  Hinweis: ${item.note}` : ""}`;
    })
    .join("\n\n");
  const totalsHtml = [
    ["Zwischensumme", order.subtotalCents],
    ["Pfand", order.depositCents],
    ["Liefergebühr", order.deliveryFeeCents],
    ["Gesamt", order.totalCents],
  ]
    .map(
      ([label, cents], index) =>
        `<tr><td style="padding:4px 0;${index === 3 ? "font-weight:800;border-top:2px solid #2a2521;padding-top:8px" : ""}">${label}</td><td style="padding:4px 0;text-align:right;${index === 3 ? "font-weight:800;border-top:2px solid #2a2521;padding-top:8px" : ""}">${escapeHtml(formatEuro(cents as number))}</td></tr>`,
    )
    .join("");
  const totalsText = `Zwischensumme: ${formatEuro(order.subtotalCents)}\nPfand: ${formatEuro(order.depositCents)}\nLiefergebühr: ${formatEuro(order.deliveryFeeCents)}\nGesamt: ${formatEuro(order.totalCents)}`;
  const customerHtml = isBranch
    ? `<div style="background:#fff7e8;border-radius:12px;padding:14px;margin:18px 0"><strong>${escapeHtml(order.customerName ?? "–")}</strong><br>${escapeHtml(order.customerEmail ?? "–")}<br>${escapeHtml(order.customerPhone ?? "–")}${order.deliveryAddress ? `<br>${escapeHtml(order.deliveryAddress)}` : ""}${order.notes ? `<br><br><strong>Bestellhinweis:</strong> ${escapeHtml(order.notes)}` : ""}</div>`
    : "";
  const cancellationHtml =
    event === "cancelled" && order.cancellationReason
      ? `<p style="background:#fff0ec;border-radius:12px;padding:14px"><strong>Grund:</strong> ${escapeHtml(order.cancellationReason)}</p>`
      : "";
  const linkHtml = link
    ? `<p style="margin:24px 0"><a href="${escapeHtml(link)}" style="background:#d94b2b;color:#fff;text-decoration:none;padding:12px 18px;border-radius:999px;font-weight:700">Bestellstatus ansehen</a></p>`
    : "";

  const html = `<!doctype html><html lang="de"><body style="margin:0;background:#f8f1e7;color:#2a2521;font-family:Arial,sans-serif"><div style="max-width:620px;margin:0 auto;padding:28px 16px"><div style="background:#2a2521;color:#fff;border-radius:18px 18px 0 0;padding:24px"><div style="font-size:13px;letter-spacing:1.5px;text-transform:uppercase">M&amp;M Burger</div><h1 style="margin:8px 0 0;font-size:28px">${escapeHtml(heading)}</h1></div><div style="background:#fff;border-radius:0 0 18px 18px;padding:24px"><p>${escapeHtml(intro)}</p><p><strong>Bestellung #${escapeHtml(order.orderNumber)}</strong><br>${escapeHtml(order.location.name)} · ${order.type === "delivery" ? "Lieferung" : "Abholung"}</p>${cancellationHtml}${customerHtml}<table style="width:100%;border-collapse:collapse;margin-top:18px">${itemRowsHtml}</table><table style="width:100%;border-collapse:collapse;margin-top:18px">${totalsHtml}</table>${linkHtml}<p style="color:#665f59;font-size:13px;margin-top:24px">${escapeHtml(order.location.address)}${order.location.phone ? `<br>${escapeHtml(order.location.phone)}` : ""}</p></div></div></body></html>`;
  const customerText = isBranch
    ? `Kunde: ${order.customerName ?? "–"}\nE-Mail: ${order.customerEmail ?? "–"}\nTelefon: ${order.customerPhone ?? "–"}${order.deliveryAddress ? `\nAdresse: ${order.deliveryAddress}` : ""}${order.notes ? `\nBestellhinweis: ${order.notes}` : ""}\n\n`
    : "";
  const cancellationText =
    event === "cancelled" && order.cancellationReason
      ? `\nGrund: ${order.cancellationReason}\n`
      : "";
  const text = `${heading}\n\n${intro}\n\nBestellung #${order.orderNumber}\n${order.location.name} · ${order.type === "delivery" ? "Lieferung" : "Abholung"}${cancellationText}\n${customerText}${itemRowsText}\n\n${totalsText}${link ? `\n\nBestellstatus: ${link}` : ""}\n\n${order.location.address}${order.location.phone ? `\n${order.location.phone}` : ""}`;
  return { subject, html, text };
}

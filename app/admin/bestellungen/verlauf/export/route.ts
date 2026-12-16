import { resolveAdminBranchSelection } from "@/lib/admin/context";
import { getOrderHistory, historyFilterSchema } from "@/lib/admin/orders";
import { formatBerlinDateTime } from "@/lib/date-time";
import { de } from "@/messages/de";

function csvCell(value: string | number | null) {
  let content = value === null ? "" : String(value);
  // Prevent spreadsheet formula execution for customer-controlled text.
  if (/^[=+\-@]/.test(content)) content = `'${content}`;
  return `"${content.replaceAll('"', '""')}"`;
}

export async function GET(request: Request) {
  const search = new URL(request.url).searchParams;
  const branch = search.get("branch") ?? undefined;
  const { selection } = await resolveAdminBranchSelection(branch);
  if (!selection) return new Response("Keine Filiale", { status: 400 });
  const parsed = historyFilterSchema.safeParse(Object.fromEntries(search));
  if (!parsed.success) return new Response("Ungültige Filter", { status: 400 });
  const { orders } = await getOrderHistory(
    selection === "all" ? null : [selection],
    parsed.data,
  );
  const header = [
    "Bestellnummer",
    "Filiale",
    "Bestellt am",
    "Kunde",
    "E-Mail",
    "Telefon",
    "Bestellart",
    "Status",
    "Zahlungsstatus",
    "Zwischensumme (Cent)",
    "Pfand (Cent)",
    "Liefergebühr (Cent)",
    "Gesamt (Cent)",
  ];
  const rows = orders.map((order) => [
    order.orderNumber,
    order.locationName,
    formatBerlinDateTime(order.createdAt),
    order.customer.name,
    order.customer.email,
    order.customer.phone,
    order.type === "delivery"
      ? de.admin.orders.delivery
      : de.admin.orders.pickup,
    de.ordering.orderStatus[order.status],
    de.admin.orders.paymentStatus[order.paymentStatus],
    order.subtotalCents,
    order.depositCents,
    order.deliveryFeeCents,
    order.totalCents,
  ]);
  const csv = `\uFEFF${[header, ...rows].map((row) => row.map(csvCell).join(";")).join("\r\n")}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mm-burger-bestellungen-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

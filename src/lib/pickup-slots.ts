import { getOpeningStatus } from "@/lib/opening-hours";
import type { OpeningRange } from "@/types/menu";

export function getPickupSlots(ranges: OpeningRange[], now = new Date()) {
  const first = new Date(now.getTime() + 30 * 60_000);
  first.setMinutes(Math.ceil(first.getMinutes() / 15) * 15, 0, 0);
  return Array.from(
    { length: 16 },
    (_, index) => new Date(first.getTime() + index * 15 * 60_000),
  )
    .filter((date) => getOpeningStatus(ranges, date).isOpen)
    .map((date) => ({
      value: date.toISOString(),
      label: new Intl.DateTimeFormat("de-DE", {
        timeZone: "Europe/Berlin",
        weekday: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(date),
    }));
}

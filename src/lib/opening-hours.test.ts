import { describe, expect, it } from "vitest";

import { getOpeningStatus } from "./opening-hours";
import type { OpeningRange } from "@/types/menu";

function range(
  weekday: number,
  open_time: string,
  close_time: string,
): OpeningRange {
  return { id: `${weekday}-${open_time}`, weekday, open_time, close_time };
}

describe("getOpeningStatus", () => {
  it("uses Europe/Berlin local time", () => {
    const status = getOpeningStatus(
      [range(1, "09:00", "12:00")],
      new Date("2026-01-05T09:00:00Z"),
    );
    expect(status.isOpen).toBe(true);
  });

  it("supports multiple ranges on the same day", () => {
    const status = getOpeningStatus(
      [range(1, "10:00", "14:00"), range(1, "17:00", "21:00")],
      new Date("2026-01-05T14:30:00Z"),
    );
    expect(status.isOpen).toBe(false);
    expect(status.nextOpening).toMatchObject({ dayOffset: 0, time: "17:00" });
  });

  it("keeps an overnight range open after midnight", () => {
    const status = getOpeningStatus(
      [range(5, "22:00", "02:00")],
      new Date("2026-01-10T00:30:00Z"),
    );
    expect(status.isOpen).toBe(true);
  });

  it("returns the next weekly opening", () => {
    const status = getOpeningStatus(
      [range(1, "09:00", "12:00")],
      new Date("2026-01-05T13:00:00Z"),
    );
    expect(status.nextOpening).toMatchObject({
      dayOffset: 7,
      weekday: 1,
      time: "09:00",
    });
  });

  it("handles locations without opening ranges", () => {
    expect(getOpeningStatus([], new Date("2026-01-05T09:00:00Z"))).toEqual({
      isOpen: false,
      nextOpening: null,
    });
  });
});

import { describe, expect, it } from "vitest";

import { berlinDayUtcRange } from "./date-time";

describe("Berlin day boundaries", () => {
  it("handles the 23-hour DST start day", () => {
    expect(berlinDayUtcRange("2026-03-29T12:00:00Z")).toEqual({
      start: "2026-03-28T23:00:00.000Z",
      end: "2026-03-29T22:00:00.000Z",
    });
  });

  it("handles the 25-hour DST end day", () => {
    expect(berlinDayUtcRange("2026-10-25T12:00:00Z")).toEqual({
      start: "2026-10-24T22:00:00.000Z",
      end: "2026-10-25T23:00:00.000Z",
    });
  });
});

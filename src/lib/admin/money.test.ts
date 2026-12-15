import { describe, expect, it } from "vitest";

import {
  applyPercentageToCents,
  parseEuroCents,
  parsePercentageBasisPoints,
  parseSignedEuroCents,
} from "./money";

describe("admin money parsing", () => {
  it("parses euro strings without floating point money", () => {
    expect(parseEuroCents("12,49")).toBe(1249);
    expect(parseEuroCents("3")).toBe(300);
    expect(parseEuroCents("1.234")).toBeNull();
    expect(parseSignedEuroCents("-0,50")).toBe(-50);
  });

  it("applies percentage changes with integer rounding", () => {
    expect(parsePercentageBasisPoints("10,5")).toBe(1050);
    expect(applyPercentageToCents(999, 1000)).toBe(1099);
    expect(applyPercentageToCents(1000, -10_000)).toBe(0);
  });
});

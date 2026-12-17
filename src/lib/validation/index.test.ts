import { describe, expect, it } from "vitest";

import {
  emailValueSchema,
  passwordValueSchema,
  phoneValueSchema,
  postalCodeValueSchema,
  quantityValueSchema,
} from "./index";

describe("shared input validation", () => {
  it("normalizes valid email addresses", () => {
    expect(emailValueSchema.parse("  TEST@Example.DE ")).toBe(
      "test@example.de",
    );
  });

  it.each(["bad", "a@", `${"a".repeat(245)}@example.de`])(
    "rejects invalid email %s",
    (value) => expect(emailValueSchema.safeParse(value).success).toBe(false),
  );

  it.each([
    ["0231 628 720 87", "+4923162872087"],
    ["0231-62872087", "+4923162872087"],
    ["+49 231 6287208 7", "+4923162872087"],
  ])("normalizes %s to E.164", (input, expected) => {
    expect(phoneValueSchema.parse(input)).toBe(expected);
  });

  it.each(["123", "0231 ABC", "+49 000 1234"])(
    "rejects impossible phone %s",
    (value) => expect(phoneValueSchema.safeParse(value).success).toBe(false),
  );

  it("accepts the password boundaries", () => {
    expect(passwordValueSchema.safeParse("Abcdefg!").success).toBe(true);
    expect(passwordValueSchema.safeParse(`A!${"a".repeat(70)}`).success).toBe(
      true,
    );
  });

  it.each([
    "Abcdef!",
    "abcdefgh!",
    "ABCDEFGH!",
    "Abcdefgh",
    `A!${"a".repeat(71)}`,
  ])("rejects password rule violation", (value) =>
    expect(passwordValueSchema.safeParse(value).success).toBe(false),
  );

  it.each(["44359", "10115"])("accepts postal code %s", (value) => {
    expect(postalCodeValueSchema.safeParse(value).success).toBe(true);
  });

  it.each(["4435", "443590", "44A59"])("rejects postal code %s", (value) => {
    expect(postalCodeValueSchema.safeParse(value).success).toBe(false);
  });

  it.each([1, 99])("accepts quantity %d", (value) => {
    expect(quantityValueSchema.safeParse(value).success).toBe(true);
  });

  it.each([0, 100, 1.5])("rejects quantity %s", (value) => {
    expect(quantityValueSchema.safeParse(value).success).toBe(false);
  });
});

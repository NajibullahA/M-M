export function parseEuroCents(value: string) {
  const normalized = value.trim().replace(/\s/g, "").replace(",", ".");
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) return null;
  const euros = BigInt(match[1]);
  const decimals = (match[2] ?? "").padEnd(2, "0");
  const cents = euros * BigInt(100) + BigInt(decimals || "0");
  return cents <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(cents) : null;
}

export function parseSignedEuroCents(value: string) {
  const trimmed = value.trim();
  const sign = trimmed.startsWith("-") ? -1 : 1;
  const unsigned = /^[+-]/.test(trimmed) ? trimmed.slice(1) : trimmed;
  const cents = parseEuroCents(unsigned);
  return cents === null ? null : cents * sign;
}

export function euroInputValue(cents: number) {
  const value = BigInt(cents);
  const absolute = value < BigInt(0) ? -value : value;
  const sign = value < BigInt(0) ? "-" : "";
  const euros = absolute / BigInt(100);
  const remainder = absolute % BigInt(100);
  return `${sign}${euros},${remainder.toString().padStart(2, "0")}`;
}

export function parsePercentageBasisPoints(value: string) {
  const normalized = value.trim().replace(",", ".");
  const match = /^([+-]?)(\d+)(?:\.(\d{1,2}))?$/.exec(normalized);
  if (!match) return null;
  const sign = match[1] === "-" ? -1 : 1;
  const basisPoints =
    Number(match[2]) * 100 + Number((match[3] ?? "").padEnd(2, "0"));
  return Number.isSafeInteger(basisPoints) ? basisPoints * sign : null;
}

export function applyPercentageToCents(cents: number, basisPoints: number) {
  const factor = BigInt(10_000 + basisPoints);
  if (factor < BigInt(0)) return null;
  const numerator = BigInt(cents) * factor;
  return Number((numerator + BigInt(5_000)) / BigInt(10_000));
}

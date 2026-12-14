export function formatEuro(cents: number) {
  const value = BigInt(cents);
  const zero = BigInt(0);
  const centsPerEuro = BigInt(100);
  const sign = value < zero ? "−" : "";
  const absoluteCents = value < zero ? -value : value;
  const euros = absoluteCents / centsPerEuro;
  const remainder = absoluteCents % centsPerEuro;
  const formattedEuros = new Intl.NumberFormat("de-DE", {
    maximumFractionDigits: 0,
  }).format(euros);
  return `${sign}${formattedEuros},${remainder.toString().padStart(2, "0")} €`;
}

/** Money is stored in cents everywhere; it is only formatted for display. */
export function formatCurrency(cents: number): string {
  const isWholeDollars = cents % 100 === 0;

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: isWholeDollars ? 0 : 2,
    maximumFractionDigits: isWholeDollars ? 0 : 2,
  }).format(cents / 100);
}

/** Areas are stored in square meters. */
export function formatArea(squareMeters: number): string {
  return `${new Intl.NumberFormat("en-US").format(squareMeters)} m²`;
}

/** Service charges are stored as whole Egyptian pounds, not cents. */
export function formatEgp(amount: number): string {
  return new Intl.NumberFormat("en-EG", {
    style: "currency",
    currency: "EGP",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) {
    return "—";
  }
  if (minutes < 60) {
    return `${minutes} min`;
  }
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder === 0
    ? `${hours} hr`
    : `${hours} hr ${remainder} min`;
}

export function formatPercent(value: number): string {
  return `${new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 0,
  }).format(value)}%`;
}

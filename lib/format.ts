const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** Trim a trailing ".0": 4.0 -> "4", 48.5 -> "48.5". */
function trim(value: number, digits = 1): string {
  return Number(value.toFixed(digits)).toString();
}

/** Full Indian-format rupees: 4850000 -> "₹48,50,000". */
export function formatINR(amount: number): string {
  return `${amount < 0 ? "-" : ""}₹${inr.format(Math.abs(Math.round(amount)))}`;
}

/** Compact rupees in lakh or crore: 4850000 -> "₹48.5 L", 25000000 -> "₹2.5 Cr". */
export function formatCompactINR(amount: number): string {
  const sign = amount < 0 ? "-" : "";
  const abs = Math.abs(amount);
  if (abs >= 1e7) return `${sign}₹${trim(abs / 1e7, 2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${trim(abs / 1e5)} L`;
  return formatINR(amount);
}

/** Signed points: 6 -> "+6", -7 -> "-7", 0 -> "0". */
export function formatPoints(points: number): string {
  return points > 0 ? `+${points}` : `${points}`;
}

export { trim as trimNumber };

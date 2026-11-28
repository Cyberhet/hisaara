/** All money in HISAARA is stored and computed as integer paise. Never use floats for currency. */

export function rupeesToPaise(rupees: number): number {
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export function formatPaise(paise: number): string {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const fraction = abs % 100;
  const rupeesStr = rupees.toLocaleString("en-IN");
  if (fraction === 0) return `${sign}₹${rupeesStr}`;
  return `${sign}₹${rupeesStr}.${fraction.toString().padStart(2, "0")}`;
}

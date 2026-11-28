import { paiseToRupees } from "@/lib/money";

/** Standard UPI deep-link format (works with GPay/PhonePe/Paytm/BHIM). */
export function buildUpiLink(input: { vpa: string; payeeName: string; amountPaise: number; note: string; referenceId: string }): string {
  const params = new URLSearchParams({
    pa: input.vpa,
    pn: input.payeeName,
    am: paiseToRupees(input.amountPaise).toFixed(2),
    cu: "INR",
    tn: input.note,
    tr: input.referenceId,
  });
  return `upi://pay?${params.toString()}`;
}

import { formatPaise } from "@/lib/money";

/** Renders a Work Fingerprint event into a human-readable line, shared by
 * the worker-side agreement page and the public contractor portal. */
export function describeEvent(type: string, actor: string, payload: Record<string, unknown>): string {
  const who = actor === "worker" ? "You" : actor === "contractor" ? "Contractor" : "System";
  switch (type) {
    case "created":
      return `${who} created the agreement: ${payload.quantity} ${payload.item} at ${formatPaise(Number(payload.unitRatePaise))}/unit = ${formatPaise(Number(payload.totalValuePaise))}.`;
    case "acknowledged":
      return `${who} acknowledged the agreement.`;
    case "delivery":
      return `${who} recorded delivery of ${payload.quantity} (total delivered: ${payload.totalDelivered}).`;
    case "payment_recorded":
      return `${who} recorded a payment of ${formatPaise(Number(payload.amountPaise))} (${payload.method}).`;
    case "payment_acknowledged":
      return `${who} acknowledged a payment of ${formatPaise(Number(payload.amountPaise))}.`;
    case "rate_drift_detected":
      return `${who} stated a rate of ${formatPaise(Number(payload.claimedRatePaise))} vs the agreed ${formatPaise(Number(payload.originalRatePaise))} — discrepancy ${formatPaise(Math.abs(Number(payload.discrepancyPaise)))}.`;
    case "payment_drift_detected":
      return `${who} claimed ${formatPaise(Number(payload.claimedAmountPaise))} paid vs the recorded ${formatPaise(Number(payload.recordedTotalPaise))} — discrepancy ${formatPaise(Math.abs(Number(payload.discrepancyPaise)))}.`;
    case "correction_suggested":
      return `${who} suggested changing ${payload.field} from ${payload.oldValue} to ${payload.newValue}.`;
    case "correction_applied":
      return `${who} applied a correction to ${payload.field} → ${payload.newValue}.`;
    case "correction_rejected":
      return `${who} rejected a suggested correction to ${payload.field}.`;
    case "rate_dispute_resolved":
      return `${who} marked the rate dispute as reconciled.`;
    case "payment_dispute_resolved":
      return `${who} marked the payment dispute as reconciled.`;
    default:
      return `${who}: ${type}`;
  }
}

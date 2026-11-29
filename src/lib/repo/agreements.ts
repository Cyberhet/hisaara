import { getDb } from "@/lib/db";
import { newId, newToken } from "@/lib/ids";
import { findOrCreateContractor, getContractor } from "@/lib/repo/contractors";
import { createNotification } from "@/lib/repo/notifications";
import { createReminder } from "@/lib/repo/reminders";
import { earnedPaise, outstandingPaise, paymentDiscrepancyPaise, rateDiscrepancyPaise } from "@/lib/drift";
import {
  CorrectionField,
  MAX_MONEY_PAISE,
  normalizeCorrectionValue,
  normalizeDueAt,
} from "@/lib/validation";

export interface Agreement {
  id: string;
  worker_id: string;
  contractor_id: string;
  item: string;
  quantity: number;
  unit_rate_paise: number;
  total_value_paise: number;
  delivered_quantity: number;
  status: "pending_acknowledgment" | "acknowledged" | "disputed";
  share_token: string;
  due_at: string | null;
  created_at: string;
  acknowledged_at: string | null;
}

export interface AgreementEvent {
  id: string;
  agreement_id: string;
  type: string;
  actor: "worker" | "contractor" | "system";
  payload_json: string;
  created_at: string;
}

export interface Payment {
  id: string;
  agreement_id: string;
  amount_paise: number;
  method: string;
  kind: string;
  status: "worker_recorded" | "mutually_acknowledged" | "provider_verified";
  recorded_by: "worker" | "contractor";
  receipt_token: string | null;
  created_at: string;
  acknowledged_at: string | null;
}

/** A receipt is a public capability link. It deliberately exposes no share
 * token (which would grant write access) and no full agreement payload. */
export interface ReceiptView {
  payment: Pick<
    Payment,
    "id" | "agreement_id" | "amount_paise" | "method" | "kind" | "status" | "recorded_by" | "created_at" | "acknowledged_at"
  >;
  item: string;
}

function logEvent(agreementId: string, type: string, actor: "worker" | "contractor" | "system", payload: object): void {
  getDb()
    .prepare("INSERT INTO agreement_events (id, agreement_id, type, actor, payload_json) VALUES (?, ?, ?, ?, ?)")
    .run(newId(), agreementId, type, actor, JSON.stringify(payload));
}

export function getAgreement(id: string): Agreement | undefined {
  return getDb().prepare("SELECT * FROM agreements WHERE id = ?").get(id) as Agreement | undefined;
}

export function getAgreementByShareToken(token: string): Agreement | undefined {
  return getDb().prepare("SELECT * FROM agreements WHERE share_token = ?").get(token) as Agreement | undefined;
}

export function listAgreementsForWorker(workerId: string): Agreement[] {
  return getDb().prepare("SELECT * FROM agreements WHERE worker_id = ? ORDER BY created_at DESC").all(workerId) as Agreement[];
}

/** Best-effort match for voice follow-ups that don't name a contractor —
 * prefers an open agreement for the same item, falling back to the most
 * recent open agreement. Returns null when nothing sensible matches, which
 * the UI must surface as "select which agreement" rather than guessing. */
export function findBestOpenAgreementMatch(workerId: string, item?: string | null): Agreement | null {
  const agreements = listAgreementsForWorker(workerId).filter((a) => a.delivered_quantity < a.quantity);
  if (agreements.length === 0) return null;
  if (item) {
    const byItem = agreements.find((a) => a.item.toLowerCase() === item.toLowerCase());
    if (byItem) return byItem;
  }
  return agreements[0];
}

/** Name-aware match for voice follow-ups that DO name a contractor
 * ("Rafiq ko 300 de diye") — prefers that contractor's most recent open
 * agreement over the generic "most recent of any contractor" fallback. */
export function findAgreementByContractorName(workerId: string, name: string): Agreement | null {
  const open = listAgreementsForWorker(workerId).filter((a) => a.delivered_quantity < a.quantity);
  const db = getDb();
  for (const agreement of open) {
    const contractor = getContractor(agreement.contractor_id);
    if (contractor && contractor.name.toLowerCase().includes(name.toLowerCase())) return agreement;
  }
  // Fall back to any agreement (even settled) for that contractor, so a
  // correction/query about a finished order still resolves.
  const literalName = name.replace(/[\\%_]/g, "\\$&");
  const row = db
    .prepare(
      `SELECT a.* FROM agreements a JOIN contractors c ON c.id = a.contractor_id
       WHERE a.worker_id = ? AND c.name LIKE ? ESCAPE '\\' ORDER BY a.created_at DESC LIMIT 1`
    )
    .get(workerId, `%${literalName}%`) as Agreement | undefined;
  return row ?? null;
}

export function getMostRecentAgreement(workerId: string): Agreement | null {
  const agreements = listAgreementsForWorker(workerId);
  return agreements[0] ?? null;
}

/** Sets a delivery deadline and, the first time, a linked reminder. The
 * deadline is only ever set by the worker — never inferred from voice of
 * the other party. */
export function setAgreementDeadline(id: string, dueAt: string): Agreement {
  const db = getDb();
  const normalized = normalizeDueAt(dueAt);
  const run = db.transaction(() => {
    const agreement = getAgreement(id);
    if (!agreement) throw new Error("not_found");
    const firstDeadline = agreement.due_at === null;
    db.prepare("UPDATE agreements SET due_at = ? WHERE id = ?").run(normalized, id);
    logEvent(id, "deadline_set", "worker", { dueAt: normalized });
    if (firstDeadline) {
      const contractor = getContractor(agreement.contractor_id);
      createReminder(
        agreement.worker_id,
        `Deliver ${agreement.quantity} ${agreement.item} to ${contractor?.name ?? "contractor"} by ${normalized.slice(0, 10)}.`,
        normalized,
        id
      );
    }
    return getAgreement(id)!;
  });
  return run();
}

export function aggregateOutstanding(workerId: string) {
  const agreements = listAgreementsForWorker(workerId);
  const breakdown = agreements.map((a) => ({ agreement: a, ledger: getLedger(a.id), contractor: getContractor(a.contractor_id) }));
  const totalOutstandingPaise = breakdown.reduce((sum, b) => sum + Math.max(0, b.ledger.outstandingPaise), 0);
  return { totalOutstandingPaise, breakdown };
}

export function getWorkFingerprint(agreementId: string): AgreementEvent[] {
  return getDb()
    .prepare("SELECT * FROM agreement_events WHERE agreement_id = ? ORDER BY created_at ASC")
    .all(agreementId) as AgreementEvent[];
}

export function createAgreement(input: {
  workerId: string;
  contractorName: string;
  contractorPhone?: string | null;
  item: string;
  quantity: number;
  unitRatePaise: number;
}): Agreement {
  const db = getDb();
  const contractor = findOrCreateContractor(input.workerId, input.contractorName, input.contractorPhone ?? null);
  const id = newId();
  const shareToken = newToken();
  const totalValuePaise = Math.round(input.quantity * input.unitRatePaise);
  if (!Number.isSafeInteger(totalValuePaise) || totalValuePaise > MAX_MONEY_PAISE) throw new Error("amount_overflow");

  const run = db.transaction(() => {
    db.prepare(
      `INSERT INTO agreements (id, worker_id, contractor_id, item, quantity, unit_rate_paise, total_value_paise, share_token)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, input.workerId, contractor.id, input.item, input.quantity, input.unitRatePaise, totalValuePaise, shareToken);
    logEvent(id, "created", "worker", {
      contractorName: contractor.name,
      item: input.item,
      quantity: input.quantity,
      unitRatePaise: input.unitRatePaise,
      totalValuePaise,
    });
  });
  run();
  return getAgreement(id)!;
}

export function acknowledgeAgreement(shareToken: string): Agreement {
  const db = getDb();
  const agreement = getAgreementByShareToken(shareToken);
  if (!agreement) throw new Error("not_found");
  db.prepare("UPDATE agreements SET status = 'acknowledged', acknowledged_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(agreement.id);
  logEvent(agreement.id, "acknowledged", "contractor", {});
  const contractor = getContractor(agreement.contractor_id);
  createNotification(agreement.worker_id, "acknowledgment", `${contractor?.name ?? "Contractor"} acknowledged the agreement for ${agreement.quantity} ${agreement.item}.`, agreement.id);
  return getAgreement(agreement.id)!;
}

export function suggestCorrection(input: { agreementId: string; suggestedBy: "worker" | "contractor"; field: string; oldValue: string; newValue: string; reason?: string }) {
  const db = getDb();
  const field = input.field as CorrectionField;
  // Reject bad values at the point of proposal so they never enter the ledger.
  const newValue = String(normalizeCorrectionValue(field, input.newValue));
  const id = newId();
  db.prepare(
    "INSERT INTO corrections (id, agreement_id, suggested_by, field, old_value, new_value, reason) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(id, input.agreementId, input.suggestedBy, field, input.oldValue, newValue, input.reason ?? null);
  logEvent(input.agreementId, "correction_suggested", input.suggestedBy, { field, oldValue: input.oldValue, newValue, reason: input.reason });
  const agreement = getAgreement(input.agreementId);
  if (agreement) {
    createNotification(agreement.worker_id, "correction_suggested", `A correction was suggested: ${field} ${input.oldValue} → ${newValue}.`, agreement.id);
  }
  return db.prepare("SELECT * FROM corrections WHERE id = ?").get(id);
}

export function getCorrection(id: string) {
  return getDb().prepare("SELECT * FROM corrections WHERE id = ?").get(id) as
    | { id: string; agreement_id: string; field: string; old_value: string; new_value: string; status: string }
    | undefined;
}

export function resolveCorrection(correctionId: string, apply: boolean, resolvedBy: "worker" | "contractor") {
  const db = getDb();
  const correction = db.prepare("SELECT * FROM corrections WHERE id = ?").get(correctionId) as
    | { id: string; agreement_id: string; field: CorrectionField; old_value: string; new_value: string; status: string }
    | undefined;
  if (!correction) throw new Error("not_found");
  if (correction.status !== "pending") throw new Error("correction_not_pending");

  const run = db.transaction(() => {
    // Conditional update makes a double-tap/replay a no-op rather than
    // applying the same correction (e.g. a quantity change) twice.
    const updated = db
      .prepare("UPDATE corrections SET status = ?, resolved_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? AND status = 'pending'")
      .run(apply ? "applied" : "rejected", correctionId);
    if (updated.changes === 0) throw new Error("correction_not_pending");

    if (apply) {
      const column = { item: "item", quantity: "quantity", unit_rate_paise: "unit_rate_paise" } as const;
      const columnName = column[correction.field];
      if (!columnName) throw new Error("invalid_correction_value");
      // Legacy rows may predate validation; never coerce garbage into an
      // INTEGER column, and never overwrite a value that has since changed.
      const value = normalizeCorrectionValue(correction.field, correction.new_value);
      const agreement = getAgreement(correction.agreement_id);
      if (!agreement) throw new Error("not_found");
      if (String(agreement[columnName]) !== String(correction.old_value)) throw new Error("stale_correction");
      db.prepare(`UPDATE agreements SET ${columnName} = ? WHERE id = ?`).run(value, correction.agreement_id);
      const refreshed = getAgreement(correction.agreement_id)!;
      const totalValuePaise = Math.round(refreshed.quantity * refreshed.unit_rate_paise);
      if (!Number.isSafeInteger(totalValuePaise)) throw new Error("amount_overflow");
      db.prepare("UPDATE agreements SET total_value_paise = ? WHERE id = ?").run(totalValuePaise, correction.agreement_id);
    }
    logEvent(correction.agreement_id, apply ? "correction_applied" : "correction_rejected", resolvedBy, { field: correction.field, newValue: correction.new_value });
  });
  run();
  return db.prepare("SELECT * FROM corrections WHERE id = ?").get(correctionId);
}

/** A worker correcting their OWN just-created entry (not a contractor
 * dispute) applies immediately once confirmed — there's no second party
 * who needs to review it first. Still goes through the same
 * suggest-then-apply pipeline so the original value is preserved in the
 * Work Fingerprint either way. */
export function selfCorrect(agreementId: string, field: "item" | "quantity" | "unit_rate_paise", newValue: string): Agreement {
  const db = getDb();
  const agreement = getAgreement(agreementId);
  if (!agreement) throw new Error("not_found");
  // The worker owns this entry, but once the other party has disputed a term
  // an immediate unilateral fix would hide the disagreement. Use the
  // reviewable correction flow instead. Acknowledgment alone is allowed:
  // self-corrections stay append-only in the Work Fingerprint.
  const otherPartyEngaged = db
    .prepare(
      `SELECT
        (SELECT COUNT(*) FROM rate_claims WHERE agreement_id = ? AND status = 'open')
        + (SELECT COUNT(*) FROM payment_claims WHERE agreement_id = ? AND status = 'open')
        + (SELECT COUNT(*) FROM corrections WHERE agreement_id = ? AND suggested_by = 'contractor' AND status = 'pending') AS c`
    )
    .get(agreementId, agreementId, agreementId) as { c: number };
  if (agreement.status === "disputed" || otherPartyEngaged.c > 0) throw new Error("agreement_locked");
  const oldValue = String(agreement[field as keyof Agreement] ?? "");
  const correction = suggestCorrection({ agreementId, suggestedBy: "worker", field, oldValue, newValue }) as { id: string };
  resolveCorrection(correction.id, true, "worker");
  return getAgreement(agreementId)!;
}

export function recordDelivery(input: { agreementId: string; quantity: number; note?: string | null; actor: "worker" | "contractor" }) {
  const db = getDb();
  const id = newId();

  const run = db.transaction(() => {
    // Re-read inside the transaction: two simultaneous deliveries must not
    // both start from the same stale delivered_quantity, and neither may
    // push the timeline past the agreed quantity.
    const agreement = getAgreement(input.agreementId);
    if (!agreement) throw new Error("not_found");
    const newDelivered = agreement.delivered_quantity + input.quantity;
    if (!Number.isSafeInteger(newDelivered) || newDelivered > agreement.quantity) throw new Error("quantity_exceeded");
    db.prepare("INSERT INTO deliveries (id, agreement_id, quantity, note) VALUES (?, ?, ?, ?)").run(id, input.agreementId, input.quantity, input.note ?? null);
    db.prepare("UPDATE agreements SET delivered_quantity = ? WHERE id = ?").run(newDelivered, input.agreementId);
    logEvent(input.agreementId, "delivery", input.actor, { quantity: input.quantity, totalDelivered: newDelivered, note: input.note });
    return getAgreement(input.agreementId)!;
  });
  return run();
}

/** Soft duplicate-transaction detection: flags (does not block) a payment
 * that matches another payment for the same agreement/amount recorded in
 * the last few minutes — most likely the same event entered twice, e.g.
 * via two different devices, rather than a genuine second payment.
 * Idempotency keys already prevent exact double-submits/retries; this
 * catches the "intentional-looking duplicate" case that idempotency can't. */
export function checkDuplicatePayment(agreementId: string, amountPaise: number, withinMinutes = 5): Payment | null {
  const cutoff = new Date(Date.now() - withinMinutes * 60_000).toISOString();
  const row = getDb()
    .prepare("SELECT * FROM payments WHERE agreement_id = ? AND amount_paise = ? AND created_at >= ? ORDER BY created_at DESC LIMIT 1")
    .get(agreementId, amountPaise, cutoff) as Payment | undefined;
  return row ?? null;
}

export function recordPayment(input: {
  agreementId: string;
  amountPaise: number;
  method?: string;
  kind?: string;
  recordedBy: "worker" | "contractor";
}): Payment {
  const db = getDb();
  if (!Number.isSafeInteger(input.amountPaise) || input.amountPaise <= 0 || input.amountPaise > MAX_MONEY_PAISE) {
    throw new Error("invalid_amount");
  }
  const agreement = getAgreement(input.agreementId);
  if (!agreement) throw new Error("not_found");
  const id = newId();
  const receiptToken = newToken();

  const run = db.transaction(() => {
    db.prepare(
      `INSERT INTO payments (id, agreement_id, amount_paise, method, kind, recorded_by, receipt_token)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, input.agreementId, input.amountPaise, input.method ?? "cash", input.kind ?? "partial", input.recordedBy, receiptToken);
    logEvent(input.agreementId, "payment_recorded", input.recordedBy, { amountPaise: input.amountPaise, method: input.method ?? "cash" });
  });
  run();

  if (input.recordedBy === "contractor") {
    createNotification(agreement.worker_id, "payment_recorded", `A payment of ${input.amountPaise / 100} was recorded — please acknowledge it.`, agreement.id);
  }
  return db.prepare("SELECT * FROM payments WHERE id = ?").get(id) as Payment;
}

export function acknowledgePayment(paymentId: string, actor: "worker" | "contractor"): Payment {
  const db = getDb();
  const run = db.transaction(() => {
    const before = getPayment(paymentId);
    if (!before) throw new Error("not_found");
    const updated = db
      .prepare("UPDATE payments SET status = 'mutually_acknowledged', acknowledged_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? AND status = 'worker_recorded'")
      .run(paymentId);
    const payment = getPayment(paymentId)!;
    // Replaying an acknowledgment must not add another ledger event.
    if (updated.changes > 0) logEvent(payment.agreement_id, "payment_acknowledged", actor, { paymentId, amountPaise: payment.amount_paise });
    return payment;
  });
  return run();
}

export function getPayment(id: string): Payment | undefined {
  return getDb().prepare("SELECT * FROM payments WHERE id = ?").get(id) as Payment | undefined;
}

export function listPayments(agreementId: string): Payment[] {
  return getDb().prepare("SELECT * FROM payments WHERE agreement_id = ? ORDER BY created_at ASC").all(agreementId) as Payment[];
}

export function getPaymentByReceiptToken(token: string): ReceiptView | null {
  const payment = getDb()
    .prepare(
      "SELECT id, agreement_id, amount_paise, method, kind, status, recorded_by, created_at, acknowledged_at FROM payments WHERE receipt_token = ?"
    )
    .get(token) as ReceiptView["payment"] | undefined;
  if (!payment) return null;
  const agreement = getAgreement(payment.agreement_id);
  if (!agreement) return null;
  return { payment, item: agreement.item };
}

export function totalPaidPaise(agreementId: string): number {
  const row = getDb().prepare("SELECT COALESCE(SUM(amount_paise), 0) as total FROM payments WHERE agreement_id = ?").get(agreementId) as { total: number };
  return row.total;
}

export function getLedger(agreementId: string) {
  const agreement = getAgreement(agreementId);
  if (!agreement) throw new Error("not_found");
  const earned = earnedPaise(agreement.delivered_quantity, agreement.unit_rate_paise);
  const paid = totalPaidPaise(agreementId);
  return {
    agreedValuePaise: agreement.total_value_paise,
    earnedPaise: earned,
    totalPaidPaise: paid,
    outstandingPaise: outstandingPaise(earned, paid),
    deliveredQuantity: agreement.delivered_quantity,
    remainingQuantity: agreement.quantity - agreement.delivered_quantity,
  };
}

/** Promise Drift Detector: records a conflicting rate claim without ever
 * touching the original agreement's stored rate. */
export function recordRateClaim(input: { agreementId: string; claimedBy: "worker" | "contractor"; claimedRatePaise: number; note?: string }) {
  const db = getDb();
  const agreement = getAgreement(input.agreementId);
  if (!agreement) throw new Error("not_found");
  const discrepancy = rateDiscrepancyPaise(agreement.unit_rate_paise, input.claimedRatePaise, agreement.quantity);
  const id = newId();
  db.prepare(
    "INSERT INTO rate_claims (id, agreement_id, claimed_by, claimed_rate_paise, note, discrepancy_paise) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, input.agreementId, input.claimedBy, input.claimedRatePaise, input.note ?? null, discrepancy);
  logEvent(input.agreementId, "rate_drift_detected", input.claimedBy, { claimedRatePaise: input.claimedRatePaise, originalRatePaise: agreement.unit_rate_paise, discrepancyPaise: discrepancy });
  if (discrepancy !== 0) {
    createNotification(agreement.worker_id, "dispute", `Rate mismatch: agreed ₹${agreement.unit_rate_paise / 100}, claimed ₹${input.claimedRatePaise / 100} — potential discrepancy of ₹${Math.abs(discrepancy) / 100}.`, agreement.id);
  }
  return db.prepare("SELECT * FROM rate_claims WHERE id = ?").get(id);
}

/** Hisaab Milao: records a conflicting payment-total claim for reconciliation. */
export function recordPaymentClaim(input: { agreementId: string; claimedBy: "worker" | "contractor"; claimedAmountPaise: number; note?: string }) {
  const db = getDb();
  const agreement = getAgreement(input.agreementId);
  if (!agreement) throw new Error("not_found");
  const recordedTotal = totalPaidPaise(input.agreementId);
  const discrepancy = paymentDiscrepancyPaise(recordedTotal, input.claimedAmountPaise);
  const id = newId();
  db.prepare(
    "INSERT INTO payment_claims (id, agreement_id, claimed_by, claimed_amount_paise, note, discrepancy_paise) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, input.agreementId, input.claimedBy, input.claimedAmountPaise, input.note ?? null, discrepancy);
  logEvent(input.agreementId, "payment_drift_detected", input.claimedBy, { claimedAmountPaise: input.claimedAmountPaise, recordedTotalPaise: recordedTotal, discrepancyPaise: discrepancy });
  if (discrepancy !== 0) {
    createNotification(agreement.worker_id, "dispute", `Payment mismatch: recorded ₹${recordedTotal / 100}, claimed ₹${input.claimedAmountPaise / 100} — discrepancy of ₹${discrepancy / 100}.`, agreement.id);
  }
  return db.prepare("SELECT * FROM payment_claims WHERE id = ?").get(id);
}

export function listOpenDisputes(workerId: string) {
  const db = getDb();
  const rateClaims = db
    .prepare(
      `SELECT rc.*, a.item, a.worker_id FROM rate_claims rc JOIN agreements a ON a.id = rc.agreement_id
       WHERE a.worker_id = ? AND rc.status = 'open' AND rc.discrepancy_paise != 0 ORDER BY rc.created_at DESC`
    )
    .all(workerId);
  const paymentClaims = db
    .prepare(
      `SELECT pc.*, a.item, a.worker_id FROM payment_claims pc JOIN agreements a ON a.id = pc.agreement_id
       WHERE a.worker_id = ? AND pc.status = 'open' AND pc.discrepancy_paise != 0 ORDER BY pc.created_at DESC`
    )
    .all(workerId);
  return { rateClaims, paymentClaims };
}

export function getRateClaim(id: string) {
  return getDb().prepare("SELECT * FROM rate_claims WHERE id = ?").get(id) as { id: string; agreement_id: string } | undefined;
}

export function getPaymentClaim(id: string) {
  return getDb().prepare("SELECT * FROM payment_claims WHERE id = ?").get(id) as { id: string; agreement_id: string } | undefined;
}

export function resolveRateClaim(id: string): boolean {
  const db = getDb();
  const run = db.transaction(() => {
    const claim = getRateClaim(id);
    const updated = db
      .prepare("UPDATE rate_claims SET status = 'reconciled', resolved_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? AND status = 'open'")
      .run(id);
    if (updated.changes > 0 && claim) logEvent(claim.agreement_id, "rate_dispute_resolved", "worker", { claimId: id });
    return updated.changes > 0;
  });
  return run();
}

export function resolvePaymentClaim(id: string): boolean {
  const db = getDb();
  const run = db.transaction(() => {
    const claim = getPaymentClaim(id);
    const updated = db
      .prepare("UPDATE payment_claims SET status = 'reconciled', resolved_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ? AND status = 'open'")
      .run(id);
    if (updated.changes > 0 && claim) logEvent(claim.agreement_id, "payment_dispute_resolved", "worker", { claimId: id });
    return updated.changes > 0;
  });
  return run();
}

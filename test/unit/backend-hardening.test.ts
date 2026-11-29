import { describe, it, expect, beforeAll, afterAll } from "vitest";
import type Database from "better-sqlite3";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  MAX_MONEY_PAISE,
  deadlineSchema,
  isValidCorrectionValue,
  isValidDueAt,
  normalizeDueAt,
  paymentSchema,
  selfCorrectSchema,
} from "@/lib/validation";

// These exercise the real SQLite repos against an isolated temp DB. Module
// imports are dynamic so the DB path is set before getDb() first runs.
let tmpDir: string;
let previousDataDir: string | undefined;
let db: Database.Database;
let repo: typeof import("@/lib/repo/agreements");
let idempotency: typeof import("@/lib/repo/idempotency");
let workers: typeof import("@/lib/repo/workers");

beforeAll(async () => {
  previousDataDir = process.env.HISAARA_DATA_DIR;
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "hisaara-backend-"));
  process.env.HISAARA_DATA_DIR = tmpDir;
  (globalThis as { __hisaaraDb?: unknown }).__hisaaraDb = undefined;
  const dbModule = await import("@/lib/db");
  db = dbModule.getDb();
  repo = await import("@/lib/repo/agreements");
  idempotency = await import("@/lib/repo/idempotency");
  workers = await import("@/lib/repo/workers");
});

afterAll(() => {
  db?.close();
  (globalThis as { __hisaaraDb?: unknown }).__hisaaraDb = undefined;
  fs.rmSync(tmpDir, { recursive: true, force: true });
  if (previousDataDir === undefined) delete process.env.HISAARA_DATA_DIR;
  else process.env.HISAARA_DATA_DIR = previousDataDir;
});

describe("financial input validation", () => {
  it("rejects negative, fractional and overflowing amounts", () => {
    for (const amountPaise of [-1, 0, 1.5, Number.NaN, Number.POSITIVE_INFINITY, MAX_MONEY_PAISE + 1]) {
      expect(paymentSchema.safeParse({ amountPaise }).success, `amount ${amountPaise}`).toBe(false);
    }
    expect(paymentSchema.safeParse({ amountPaise: 30000 }).success).toBe(true);
  });

  it("rejects non-integer and non-positive correction values", () => {
    for (const value of ["abc", "-5", "1.5", "0", "9007199254740993"]) {
      expect(selfCorrectSchema.safeParse({ field: "quantity", newValue: value }).success, value).toBe(false);
    }
    expect(selfCorrectSchema.safeParse({ field: "quantity", newValue: "40" }).success).toBe(true);
    expect(selfCorrectSchema.safeParse({ field: "item", newValue: "kurte" }).success).toBe(true);
    expect(isValidCorrectionValue("unit_rate_paise", "1800")).toBe(true);
    expect(isValidCorrectionValue("unit_rate_paise", "1e3")).toBe(false);
  });

  it("accepts real dates only, including date-only deadlines", () => {
    expect(isValidDueAt("2026-12-31")).toBe(true);
    expect(isValidDueAt("2026-12-31T18:30:00Z")).toBe(true);
    expect(deadlineSchema.safeParse({ dueAt: "2026-12-31" }).success).toBe(true);
    expect(normalizeDueAt("2026-12-31")).toBe("2026-12-31T23:59:59.000Z");
    for (const value of ["tomorrow", "12345", "2026-02-30", "2026-13-01", "2026-12-31T25:00:00Z", "Feb 30"]) {
      expect(isValidDueAt(value), value).toBe(false);
    }
  });
});

describe("idempotency", () => {
  it("is scoped, atomic across concurrent retries, and does not remember failures", async () => {
    let calls = 0;
    const run = (scope: string) =>
      idempotency.withIdempotency(scope, "same-key", () => ({ n: ++calls }));

    const first = run("worker-a:payment");
    const replay = run("worker-a:payment");
    expect(first.created).toBe(true);
    expect(replay).toEqual({ created: false, response: first.response });
    expect(calls).toBe(1);

    const otherScope = run("worker-b:payment");
    expect(otherScope.created).toBe(true);
    expect(otherScope.response).toEqual({ n: 2 });

    let concurrentCalls = 0;
    const concurrent = () =>
      idempotency.withIdempotency("worker-a:delivery", "concurrent", () => {
        concurrentCalls += 1;
        return { concurrentCalls };
      });
    await Promise.all([concurrent(), concurrent(), concurrent()]);
    expect(concurrentCalls).toBe(1);

    expect(() =>
      idempotency.withIdempotency("worker-a:payment", "throwing", () => {
        throw new Error("boom");
      })
    ).toThrow("boom");
    let retried = false;
    idempotency.withIdempotency("worker-a:payment", "throwing", () => {
      retried = true;
      return { ok: true };
    });
    expect(retried).toBe(true);
  });
});

describe("repo invariants", () => {
  const newAgreement = (quantity: number, suffix: string) => {
    workers.upsertWorker(`worker-${suffix}`, "Worker", null, "hi-en");
    return repo.createAgreement({
      workerId: `worker-${suffix}`,
      contractorName: `Rafiq ${suffix}`,
      item: "kurte",
      quantity,
      unitRatePaise: 1800,
    });
  };

  it("never leaks the share token or full agreement through a receipt", () => {
    const agreement = newAgreement(2, "receipt");
    const payment = repo.recordPayment({ agreementId: agreement.id, amountPaise: 30000, recordedBy: "worker" });
    const receipt = repo.getPaymentByReceiptToken(payment.receipt_token!);
    expect(receipt?.item).toBe("kurte");
    expect(receipt?.payment.amount_paise).toBe(30000);
    expect(JSON.stringify(receipt)).not.toContain(agreement.share_token);
    expect(receipt).not.toHaveProperty("agreement");
    expect(receipt?.payment).not.toHaveProperty("receipt_token");
  });

  it("rejects over-delivery and replays of claim resolution and acknowledgment", () => {
    const agreement = newAgreement(2, "delivery");
    repo.recordDelivery({ agreementId: agreement.id, quantity: 2, actor: "worker" });
    expect(() => repo.recordDelivery({ agreementId: agreement.id, quantity: 1, actor: "worker" })).toThrow(
      "quantity_exceeded"
    );

    const claim = repo.recordPaymentClaim({ agreementId: agreement.id, claimedBy: "worker", claimedAmountPaise: 999 }) as {
      id: string;
    };
    expect(repo.resolvePaymentClaim(claim.id)).toBe(true);
    expect(repo.resolvePaymentClaim(claim.id)).toBe(false);

    const payment = repo.recordPayment({ agreementId: agreement.id, amountPaise: 100, recordedBy: "contractor" });
    repo.acknowledgePayment(payment.id, "worker");
    repo.acknowledgePayment(payment.id, "worker");
    const events = db
      .prepare("SELECT type FROM agreement_events WHERE agreement_id = ? AND type = 'payment_acknowledged'")
      .all(agreement.id);
    expect(events).toHaveLength(1);
  });

  it("cannot apply an invalid or stale correction and cannot replay a resolution", () => {
    const agreement = newAgreement(3, "correction");
    const bad = db
      .prepare("INSERT INTO corrections (id, agreement_id, suggested_by, field, old_value, new_value) VALUES (?, ?, ?, ?, ?, ?)")
      .run("bad-correction", agreement.id, "contractor", "quantity", "3", "abc");
    expect(bad.changes).toBe(1);
    expect(() => repo.resolveCorrection("bad-correction", true, "worker")).toThrow("invalid_correction_value");

    const stale = repo.suggestCorrection({
      agreementId: agreement.id,
      suggestedBy: "contractor",
      field: "quantity",
      oldValue: "3",
      newValue: "4",
    }) as { id: string };
    db.prepare("UPDATE agreements SET quantity = 5 WHERE id = ?").run(agreement.id);
    expect(() => repo.resolveCorrection(stale.id, true, "worker")).toThrow("stale_correction");

    const fresh = newAgreement(3, "self-correct");
    const corrected = repo.selfCorrect(fresh.id, "quantity", "4");
    expect(corrected.quantity).toBe(4);
    expect(corrected.total_value_paise).toBe(4 * 1800);
    expect(() => repo.selfCorrect(fresh.id, "quantity", "abc")).toThrow("invalid_correction_value");
    const applied = db
      .prepare("SELECT id FROM corrections WHERE agreement_id = ? AND status = 'applied' ORDER BY created_at DESC LIMIT 1")
      .get(fresh.id) as { id: string };
    expect(() => repo.resolveCorrection(applied.id, true, "worker")).toThrow("correction_not_pending");
  });
});

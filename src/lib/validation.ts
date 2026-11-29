import { z } from "zod";

/** Upper bounds keep integer-paise arithmetic inside Number.MAX_SAFE_INTEGER
 * even when quantity × rate is computed, and stop absurd values entering the
 * ledger through otherwise valid JSON requests. */
export const MAX_QUANTITY = 1_000_000;
export const MAX_RATE_PAISE = 1_000_000_000; // ₹1 crore per piece — deliberately generous
export const MAX_MONEY_PAISE = 1_000_000_000_000; // ₹10 billion per record
export const MAX_IDEMPOTENCY_KEY_LENGTH = 200;
export const MAX_HOURS = 1_000; // keeps targetHourlyPaise × hours inside a safe integer

const paise = z.number().int().positive().max(MAX_MONEY_PAISE);
const nonnegativePaise = z.number().int().nonnegative().max(MAX_MONEY_PAISE);
const idempotencyKey = z.string().max(MAX_IDEMPOTENCY_KEY_LENGTH).optional();

export const onboardingSchema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(20).optional().nullable(),
  language: z.enum(["hi-en", "hi", "en", "gu"]).default("hi-en"),
});

export const createAgreementSchema = z.object({
  contractorName: z.string().trim().min(1).max(80),
  contractorPhone: z.string().trim().max(20).optional().nullable(),
  item: z.string().trim().min(1).max(80),
  quantity: z.number().int().positive().max(MAX_QUANTITY),
  unitRatePaise: z.number().int().positive().max(MAX_RATE_PAISE),
  idempotencyKey,
});

export const deliverySchema = z.object({
  quantity: z.number().int().positive().max(MAX_QUANTITY),
  note: z.string().trim().max(240).optional().nullable(),
  idempotencyKey,
});

export const paymentSchema = z.object({
  amountPaise: paise,
  method: z.enum(["cash", "upi", "bank"]).default("cash"),
  kind: z.enum(["advance", "partial", "full", "settlement"]).default("partial"),
  idempotencyKey,
});

export const rateClaimSchema = z.object({
  claimedRatePaise: z.number().int().positive().max(MAX_RATE_PAISE),
  note: z.string().trim().max(240).optional(),
  idempotencyKey,
});

export const paymentClaimSchema = z.object({
  claimedAmountPaise: nonnegativePaise,
  note: z.string().trim().max(240).optional(),
  idempotencyKey,
});

/** Corrections carry numeric fields as strings (they are diffed/displayed as
 * text). Validate them explicitly before they are ever applied to an
 * agreement — otherwise "abc", "-5", "1.5" or a huge integer can corrupt the
 * ledger when a correction is applied. */
export type CorrectionField = "item" | "quantity" | "unit_rate_paise";

export function isValidCorrectionValue(field: CorrectionField, value: string): boolean {
  const trimmed = value.trim();
  if (field === "item") return trimmed.length > 0 && trimmed.length <= 80;
  if (!/^\d+$/.test(trimmed)) return false;
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) return false;
  return parsed <= (field === "quantity" ? MAX_QUANTITY : MAX_RATE_PAISE);
}

export function normalizeCorrectionValue(field: CorrectionField, value: string): string | number {
  const trimmed = value.trim();
  if (!isValidCorrectionValue(field, trimmed)) throw new Error("invalid_correction_value");
  return field === "item" ? trimmed : Number(trimmed);
}

const correctionFields = z.enum(["item", "quantity", "unit_rate_paise"]);
const correctionObject = z.object({
  field: correctionFields,
  newValue: z.string().trim().min(1).max(80),
  reason: z.string().trim().max(240).optional(),
  idempotencyKey,
});
const validCorrection = (data: { field: CorrectionField; newValue: string }) =>
  isValidCorrectionValue(data.field, data.newValue);

export const correctionSchema = correctionObject.refine(validCorrection, {
  path: ["newValue"],
  message: "Invalid value for this field",
});
export const resolveCorrectionSchema = z.object({ apply: z.boolean(), idempotencyKey });

export const expenseSchema = z.object({
  category: z.enum(["work", "groceries", "food", "transport", "other"]),
  amountPaise: paise,
  description: z.string().trim().max(240).optional().nullable(),
  occurredAt: z.string().optional(),
});

export const workSessionSchema = z.object({
  hours: z.number().finite().positive().max(24),
  occurredAt: z.string().optional(),
});

export const voiceParseSchema = z.object({
  transcript: z.string().trim().min(1).max(1000),
});

export const savingsGoalSchema = z.object({
  name: z.string().trim().min(1).max(80),
  targetPaise: paise,
});

export const contributionSchema = z.object({
  amountPaise: paise,
  idempotencyKey,
});

export const budgetSchema = z.object({
  category: z.enum(["work", "groceries", "food", "transport", "other"]),
  monthlyLimitPaise: paise,
});

export const upiConfigSchema = z.object({
  upiVpa: z.string().trim().min(3).max(80),
});

export const fairRateEstimateSchema = z.object({
  quantity: z.number().int().positive().max(MAX_QUANTITY),
  unitRatePaise: z.number().int().positive().max(MAX_RATE_PAISE),
  expectedExpensesPaise: nonnegativePaise.default(0),
  expectedHours: z.number().finite().positive().max(MAX_HOURS),
});

export const fairRateTargetSchema = z.object({
  targetHourlyPaise: paise,
  expectedHours: z.number().finite().positive().max(MAX_HOURS),
  quantity: z.number().int().positive().max(MAX_QUANTITY),
  expectedExpensesPaise: nonnegativePaise.default(0),
});

/** Accept a calendar date (YYYY-MM-DD, as sent by <input type="date">) or a
 * timezone-qualified timestamp, but reject free-form strings that Date.parse
 * happily coerces ("Feb 30", "12345", tomorrow"). */
const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;
const ISO_TIMESTAMP = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,3})?)?(?:Z|[+-]\d{2}:\d{2})$/;

export function isValidDueAt(value: string): boolean {
  if (!DATE_ONLY.test(value) && !ISO_TIMESTAMP.test(value)) return false;
  const day = value.slice(0, 10);
  const midnight = Date.parse(`${day}T00:00:00Z`);
  if (Number.isNaN(midnight) || new Date(midnight).toISOString().slice(0, 10) !== day) return false;
  const time = value.match(/T(\d{2}):(\d{2})(?::(\d{2}))?/);
  if (time && (Number(time[1]) > 23 || Number(time[2]) > 59 || Number(time[3] ?? 0) > 59)) return false;
  return !ISO_TIMESTAMP.test(value) || !Number.isNaN(Date.parse(value));
}

/** Always persist deadlines as full ISO timestamps so sorting and display
 * are consistent. Bare dates mean end of that day in UTC. */
export function normalizeDueAt(value: string): string {
  if (!isValidDueAt(value)) throw new Error("invalid_due_at");
  return DATE_ONLY.test(value) ? `${value}T23:59:59.000Z` : new Date(value).toISOString();
}

export const dueAtSchema = z.string().refine(isValidDueAt, "Invalid date");
export const deadlineSchema = z.object({ dueAt: dueAtSchema, idempotencyKey });

export const reminderSchema = z.object({
  message: z.string().trim().min(1).max(240),
  dueAt: dueAtSchema,
  agreementId: z.string().max(80).optional().nullable(),
  idempotencyKey,
});

export const selfCorrectSchema = z
  .object({
    field: correctionFields,
    newValue: z.string().trim().min(1).max(80),
    idempotencyKey,
  })
  .refine(validCorrection, { path: ["newValue"], message: "Invalid value for this field" });

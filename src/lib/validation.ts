import { z } from "zod";

export const onboardingSchema = z.object({
  name: z.string().trim().min(1).max(80),
  phone: z.string().trim().max(20).optional().nullable(),
  language: z.enum(["hi-en", "hi", "en", "gu"]).default("hi-en"),
});

export const createAgreementSchema = z.object({
  contractorName: z.string().trim().min(1).max(80),
  contractorPhone: z.string().trim().max(20).optional().nullable(),
  item: z.string().trim().min(1).max(80),
  quantity: z.number().int().positive(),
  unitRatePaise: z.number().int().positive(),
  idempotencyKey: z.string().optional(),
});

export const deliverySchema = z.object({
  quantity: z.number().int().positive(),
  note: z.string().trim().max(240).optional().nullable(),
  idempotencyKey: z.string().optional(),
});

export const paymentSchema = z.object({
  amountPaise: z.number().int().positive(),
  method: z.enum(["cash", "upi", "bank"]).default("cash"),
  kind: z.enum(["advance", "partial", "full", "settlement"]).default("partial"),
  idempotencyKey: z.string().optional(),
});

export const rateClaimSchema = z.object({
  claimedRatePaise: z.number().int().positive(),
  note: z.string().trim().max(240).optional(),
  idempotencyKey: z.string().optional(),
});

export const paymentClaimSchema = z.object({
  claimedAmountPaise: z.number().int().nonnegative(),
  note: z.string().trim().max(240).optional(),
  idempotencyKey: z.string().optional(),
});

export const correctionSchema = z.object({
  field: z.enum(["item", "quantity", "unit_rate_paise"]),
  newValue: z.string().trim().min(1).max(80),
  reason: z.string().trim().max(240).optional(),
});

export const resolveCorrectionSchema = z.object({
  apply: z.boolean(),
});

export const expenseSchema = z.object({
  category: z.enum(["work", "groceries", "food", "transport", "other"]),
  amountPaise: z.number().int().positive(),
  description: z.string().trim().max(240).optional().nullable(),
  occurredAt: z.string().optional(),
});

export const workSessionSchema = z.object({
  hours: z.number().positive().max(24),
  occurredAt: z.string().optional(),
});

export const voiceParseSchema = z.object({
  transcript: z.string().trim().min(1).max(1000),
});

export const savingsGoalSchema = z.object({
  name: z.string().trim().min(1).max(80),
  targetPaise: z.number().int().positive(),
});

export const contributionSchema = z.object({
  amountPaise: z.number().int().positive(),
});

export const budgetSchema = z.object({
  category: z.enum(["work", "groceries", "food", "transport", "other"]),
  monthlyLimitPaise: z.number().int().positive(),
});

export const upiConfigSchema = z.object({
  upiVpa: z.string().trim().min(3).max(80),
});

export const fairRateEstimateSchema = z.object({
  quantity: z.number().int().positive(),
  unitRatePaise: z.number().int().positive(),
  expectedExpensesPaise: z.number().int().nonnegative().default(0),
  expectedHours: z.number().positive(),
});

export const fairRateTargetSchema = z.object({
  targetHourlyPaise: z.number().int().positive(),
  expectedHours: z.number().positive(),
  quantity: z.number().int().positive(),
  expectedExpensesPaise: z.number().int().nonnegative().default(0),
});

export const deadlineSchema = z.object({
  dueAt: z.string().refine((s) => !Number.isNaN(Date.parse(s)), "Invalid date"),
});

export const reminderSchema = z.object({
  message: z.string().trim().min(1).max(240),
  dueAt: z.string(),
  agreementId: z.string().optional().nullable(),
});

export const selfCorrectSchema = z.object({
  field: z.enum(["item", "quantity", "unit_rate_paise"]),
  newValue: z.string().trim().min(1).max(80),
});

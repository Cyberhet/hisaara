import { extractFirstNumber } from "@/lib/numberWords";
import { rupeesToPaise } from "@/lib/money";

/**
 * Deterministic multilingual voice parser. No ML/LLM in the loop — every
 * utterance maps to a VoiceIntent (or is flagged unrecognized) through fixed
 * keyword rules across Hindi, Hinglish, English and basic Gujarati. This is
 * intentionally rule-based: it must be auditable and must never silently
 * mutate records — every intent is surfaced as a confirmable proposal.
 */

export type VoiceIntent =
  | { type: "create_agreement"; contractorName: string; item: string; quantity: number; unitRatePaise: number; totalPaise: number; raw: string }
  | { type: "delivery"; quantity: number; item: string | null; raw: string }
  | { type: "payment_amount"; amountPaise: number; raw: string }
  | { type: "rate_mention"; ratePaise: number; raw: string }
  | { type: "expense"; amountPaise: number; category: string; description: string; raw: string }
  | { type: "work_hours"; hours: number; raw: string }
  | { type: "balance_query"; raw: string }
  | { type: "unrecognized"; raw: string };

const RUPEE_WORD = /(rupa?y[ae]s?|rs\.?|rupee?s?|₹|rupiya)/i;
const GAVE_WORK = /(\bne\b.*\b(diy[ae]|de diy[ae])\b|\bdiy[ae]\b.*\bkaam\b|handed over|gave me work|aapya|આપ્યા)/i;
const RATE_PER_UNIT = /(\bek\b\s*ka\b|\bper\s*(piece|unit)\b|\bprati\b|\beach\b|\bhar\s*ek\b)/i;
const DELIVERED = /(de\s*diy[ae]|deliver(ed)?|complete[d]?|finish(ed)?|poora\s*kiya)/i;
// Payment can be phrased from either side of the exchange — "mile" (received)
// or "diye/de diye" (gave) both describe the same money-changing-hands event.
const RECEIVED = /(\bmil[ei]\b|\bmila\b|\breceived\b|\bpaid\b|malya|મળ્યા|\bde\s*diy[ae]\b|\bdiy[ae]\b)/i;
const RATE_STATED = /(\bek\s*ka\b|\bper\s*(piece|unit)\b|\bprati\b|\beach\b|\bbola\s*tha\b|\bkaha\s*tha\b|\brate\b|\bdar\b)/i;
const EXPENSE_WORK = /(kaam\s*ka\s*kharcha|work\s*expense)/i;
const EXPENSE_GROCERY = /(groceries?|grocery|saman|ration)/i;
const EXPENSE_FOOD = /(khana|food|nashta)/i;
const EXPENSE_TRANSPORT = /(transport|safar|kiraya|bus|auto)/i;
const EXPENSE_GENERIC = /(kharch[ae]|expense|khareed)/i;
const HOURS = /(ghant[ae]|hour|ghanta|કલાક)/i;
const BALANCE_QUERY = /(kitna\s*bakaya|outstanding|balance\s*kitna|kitne\s*paise|how\s*much\s*(is\s*)?(pending|outstanding|left)|bakaya\s*kitna)/i;

function splitClauses(text: string): string[] {
  return text
    .split(/[,;.।]|(?:\band\b)|(?:\baur\b)/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

function findAmountPaise(clause: string): number | null {
  const near = clause.match(new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${RUPEE_WORD.source}|${RUPEE_WORD.source}\\s*(\\d+(?:\\.\\d+)?)`, "i"));
  if (!near) return null;
  const n = near[1] ?? near[3];
  if (!n) return null;
  return rupeesToPaise(parseFloat(n));
}

function guessItemAfterNumber(clause: string, numberIndex: number, numberLength: number): string | null {
  const after = clause.slice(numberIndex + numberLength).trim();
  const word = after.split(/\s+/)[0]?.replace(/[^\p{L}]/gu, "");
  return word && word.length > 1 ? word : null;
}

function classifyExpenseCategory(clause: string): string {
  if (EXPENSE_WORK.test(clause)) return "work";
  if (EXPENSE_GROCERY.test(clause)) return "groceries";
  if (EXPENSE_FOOD.test(clause)) return "food";
  if (EXPENSE_TRANSPORT.test(clause)) return "transport";
  return "other";
}

/** Tries to read the whole utterance as a single new-agreement statement
 * ("Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka."), which needs the
 * contractor name + quantity from one clause and the rate from another. */
function tryParseCreateAgreement(fullText: string, clauses: string[]): VoiceIntent | null {
  if (clauses.length < 1) return null;
  const handoverClause = clauses.find((c) => GAVE_WORK.test(c));
  if (!handoverClause) return null;

  const nameMatch = handoverClause.match(/^(.*?)\s+ne\b/i);
  const contractorName = nameMatch ? nameMatch[1].trim() : null;
  if (!contractorName) return null;

  const qty = extractFirstNumber(handoverClause);
  if (!qty) return null;
  const item = guessItemAfterNumber(handoverClause, qty.index, qty.length);
  if (!item) return null;

  const rateClause = clauses.find((c) => RATE_PER_UNIT.test(c) && RUPEE_WORD.test(c)) ?? handoverClause;
  const rateAmount = findAmountPaise(rateClause);
  if (rateAmount === null) return null;

  return {
    type: "create_agreement",
    contractorName,
    item,
    quantity: qty.value,
    unitRatePaise: rateAmount,
    totalPaise: Math.round(rateAmount * qty.value),
    raw: fullText,
  };
}

function classifyClause(clause: string): VoiceIntent | null {
  if (BALANCE_QUERY.test(clause)) {
    return { type: "balance_query", raw: clause };
  }

  if (RUPEE_WORD.test(clause) && (EXPENSE_GENERIC.test(clause) || EXPENSE_GROCERY.test(clause) || EXPENSE_FOOD.test(clause) || EXPENSE_TRANSPORT.test(clause) || EXPENSE_WORK.test(clause))) {
    const amount = findAmountPaise(clause);
    if (amount !== null) {
      return { type: "expense", amountPaise: amount, category: classifyExpenseCategory(clause), description: clause, raw: clause };
    }
  }

  if (HOURS.test(clause)) {
    const n = extractFirstNumber(clause);
    if (n) return { type: "work_hours", hours: n.value, raw: clause };
  }

  if (RUPEE_WORD.test(clause) && RATE_STATED.test(clause)) {
    const amount = findAmountPaise(clause);
    if (amount !== null) return { type: "rate_mention", ratePaise: amount, raw: clause };
  }

  if (RUPEE_WORD.test(clause) && RECEIVED.test(clause)) {
    const amount = findAmountPaise(clause);
    if (amount !== null) return { type: "payment_amount", amountPaise: amount, raw: clause };
  }

  if (DELIVERED.test(clause) && !RUPEE_WORD.test(clause)) {
    const n = extractFirstNumber(clause);
    if (n) {
      const item = guessItemAfterNumber(clause, n.index, n.length);
      return { type: "delivery", quantity: n.value, item, raw: clause };
    }
  }

  return null;
}

export function parseUtterance(text: string): VoiceIntent[] {
  const trimmed = text.trim();
  if (!trimmed) return [{ type: "unrecognized", raw: text }];

  const clauses = splitClauses(trimmed);
  const createIntent = tryParseCreateAgreement(trimmed, clauses);
  if (createIntent) return [createIntent];

  const intents: VoiceIntent[] = [];
  for (const clause of clauses) {
    const intent = classifyClause(clause);
    intents.push(intent ?? { type: "unrecognized", raw: clause });
  }
  return intents.length > 0 ? intents : [{ type: "unrecognized", raw: trimmed }];
}

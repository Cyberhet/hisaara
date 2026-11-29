import { extractFirstNumber } from "@/lib/numberWords";
import { rupeesToPaise } from "@/lib/money";

/**
 * Deterministic multilingual voice parser. No ML/LLM in the loop — every
 * utterance maps to a VoiceIntent (or is flagged unrecognized) through fixed
 * keyword rules across Hindi, Hinglish, English and basic Gujarati. This is
 * intentionally rule-based: it must be auditable and must never silently
 * mutate records — every intent is surfaced as a confirmable proposal.
 *
 * "Context" (ambiguous references, follow-ups, clarification answers) is
 * handled two ways, deliberately NOT by tracking a hidden conversation
 * state machine inside the parser itself:
 *  - A reference with no name ("usko 300 de diye") resolves at the API
 *    layer against the worker's most recent open agreement — the DB *is*
 *    the context, so this works correctly even across page reloads.
 *  - A reference WITH a name ("Rafiq ko 300 de diye") carries that name on
 *    the intent so the API layer can match a specific contractor instead.
 *  - A genuinely missing required field (no rate mentioned when creating
 *    an agreement) produces `clarification_needed`, which the client
 *    answers by capturing the next utterance as just that field's value —
 *    see `src/app/speak/page.tsx`.
 */

export type VoiceIntent =
  | { type: "create_agreement"; contractorName: string; item: string; quantity: number; unitRatePaise: number; totalPaise: number; raw: string }
  | { type: "clarification_needed"; field: "unitRatePaise"; question: string; partial: { contractorName: string; item: string; quantity: number }; raw: string }
  | { type: "delivery"; quantity: number; item: string | null; contractorName: string | null; raw: string }
  | { type: "payment_amount"; amountPaise: number; contractorName: string | null; raw: string }
  | { type: "rate_mention"; ratePaise: number; contractorName: string | null; raw: string }
  | { type: "correction_mention"; field: "unit_rate_paise"; newRatePaise: number; raw: string }
  | { type: "expense"; amountPaise: number; category: string; description: string; raw: string }
  | { type: "work_hours"; hours: number; raw: string }
  | { type: "balance_query"; raw: string }
  | { type: "earnings_query"; raw: string }
  | { type: "expense_query"; category: string | null; raw: string }
  | { type: "pending_work_query"; raw: string }
  | { type: "contractor_query"; contractorName: string; raw: string }
  | { type: "savings_goal"; name: string; targetPaise: number; raw: string }
  | { type: "reminder"; message: string; dueInDays: number; raw: string }
  | { type: "payment_request"; contractorName: string | null; raw: string }
  | { type: "unrecognized"; raw: string };

const RUPEE_WORD = /(rupa?y[ae]s?|rs\.?|rupee?s?|₹|rupiya|રૂપિયા)/i;
const GAVE_WORK = /(\bne\b.*\b(diy[ae]|de diy[ae])\b|\bdiy[ae]\b.*\bkaam\b|handed over|gave me work|aapya|આપ્યા)/i;
const RATE_PER_UNIT = /(\bek\b\s*ka\b|\bper\s*(piece|unit)\b|\bprati\b|\beach\b|\bhar\s*ek\b)/i;
const DELIVERED = /(de\s*diy[ae]|deliver(ed)?|complete[d]?|finish(ed)?|poora\s*kiya|ડિલિવર)/i;
// Payment can be phrased from either side of the exchange — "mile" (received)
// or "diye/de diye" (gave) both describe the same money-changing-hands event.
const RECEIVED = /(\bmil[ei]\b|\bmila\b|\breceived\b|\bpaid\b|malya|મળ્યા|\bde\s*diy[ae]\b|\bdiy[ae]\b)/i;
const RATE_STATED = /(\bek\s*ka\b|\bper\s*(piece|unit)\b|\bprati\b|\beach\b|\bbola\s*tha\b|\bkaha\s*tha\b|\brate\b|\bdar\b)/i;
const EXPENSE_WORK = /(kaam\s*ka\s*kharcha|work\s*expense)/i;
const EXPENSE_GROCERY = /(groceries?|grocery|saman|ration)/i;
const EXPENSE_FOOD = /(khana|food|nashta)/i;
const EXPENSE_TRANSPORT = /(transport|safar|kiraya|bus|auto)/i;
const EXPENSE_GENERIC = /(kharch[ae]|expense|khareed|ખર્ચ)/i;
const HOURS = /(ghant[ae]|hour|ghanta|કલાક)/i;
const CORRECTION_WORD = /(\bgalat\b|\bwrong\b|\bmistake\b|\bsudhaar\b|\bcorrection\b|\bactually\b)/i;
const PENDING_WORK_QUERY = /(kaam\s*(kya\s*)?baki|baki\s*kaam|pending\s*(work|kaam|orders?)|what.*pending\s*(work|order)|kitna\s*kaam\s*(baki|pending)|કામ\s*બાકી)/i;
const EARNINGS_QUERY = /(kitna\s*kamaya|kamaya\s*hai|earnings?|kama\s*raha|how\s*much.*(earn|kamaya)|total\s*earned|earned\s*kitna|કમાણી)/i;
const EXPENSE_QUERY = /(kharcha\s*kitna|kitna\s*kharch|how\s*much.*(spend|spent)|spending\s*kitna|expenses?\s*kitn[ae]|ખર્ચ\s*કેટલો)/i;
const BALANCE_QUERY = /(kitna\s*bakaya|outstanding|balance\s*kitna|kitne\s*paise|how\s*much\s*(is\s*)?(pending|outstanding|left)|bakaya\s*kitna|બાકી\s*કેટલું)/i;
const SAVINGS_GOAL = /(bachat|bachao|savings?\s*goal|save\s*(for|up|\d)|goal\s*banao|bachana\s*hai|બચત)/i;
const REMINDER_WORD = /(yaad\s*dila|remind\s*me|reminder\s*laga|yaad\s*rakh|રિમાઇન્ડર|યાદ\s*અપાવો)/i;
const PAYMENT_REQUEST = /(payment\s*maango|paisa\s*maango|request\s*payment|payment\s*ka\s*request|maango\s*paisa)/i;
const TODAY_WORD = /(\baaj\b|\btoday\b)/i;

function splitClauses(text: string): string[] {
  return text
    .split(/[,;.।]|(?:\band\b)|(?:\baur\b)/i)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

const AMOUNT_TOKEN = String.raw`(?:\d+(?:\.\d+)?|[a-zA-Z]+)(?:\s+(?:sau|hundred|hazaar|hazar|thousand|lakh|lac))?`;

function findAmountPaise(clause: string): number | null {
  if (/[-−]\s*\d/.test(clause)) return null; // never turn "-100 rupaye" into +₹100
  // Accept digits or number-words immediately next to the currency word, so
  // "atharah rupaye" is ₹18 and "40 kurte ... atharah rupaye" isn't ₹40.
  const near = clause.match(new RegExp(`(${AMOUNT_TOKEN})\\s*${RUPEE_WORD.source}|${RUPEE_WORD.source}\\s*(${AMOUNT_TOKEN})`, "i"));
  const token = near?.[1] ?? near?.[2];
  if (!token) return null;
  const n = extractFirstNumber(token);
  return n ? rupeesToPaise(n.value) : null;
}

function guessItemAfterNumber(clause: string, numberIndex: number, numberLength: number): string | null {
  const after = clause.slice(numberIndex + numberLength).trim();
  const word = after.split(/\s+/)[0]?.replace(/[^\p{L}]/gu, "");
  return word && word.length > 1 ? word : null;
}

function classifyExpenseCategory(clause: string): string | null {
  if (EXPENSE_WORK.test(clause)) return "work";
  if (EXPENSE_GROCERY.test(clause)) return "groceries";
  if (EXPENSE_FOOD.test(clause)) return "food";
  if (EXPENSE_TRANSPORT.test(clause)) return "transport";
  return null;
}

/** Extracts a leading "<Name> ko/ne" reference ("Rafiq ko 300 de diye") so
 * follow-up clauses can target a specific contractor instead of falling
 * back to "most recent open agreement". Returns null when no name-like
 * prefix exists (e.g. "usko 300 de diye" — a bare pronoun, left to the
 * API-layer default). */
function extractLeadingContractorName(clause: string): string | null {
  const m = clause.match(/^(.{2,40}?)\s+(ko|ne)\b/i);
  if (!m) return null;
  const name = m[1].trim();
  if (/^(us|unhe|unko|use|uska|unka|usne|voh|woh|wo)$/i.test(name)) return null; // bare pronoun
  return name.length > 1 ? name : null;
}

/** Scans every clause for a handover ("X ne N item diye") and pairs it with
 * the nearest rate clause that hasn't already been consumed by an earlier
 * pairing — this is what lets one utterance describe several simultaneous
 * orders ("Rafiq ne 40 kurte diye 18 ka, Sameer ne 20 saree diye 50 ka"). */
function tryParseAgreements(fullText: string, clauses: string[]): VoiceIntent[] {
  const consumedRateIdx = new Set<number>();
  const results: VoiceIntent[] = [];

  for (let i = 0; i < clauses.length; i++) {
    const clause = clauses[i];
    if (!GAVE_WORK.test(clause)) continue;

    const nameMatch = clause.match(/^(.*?)\s+ne\b/i);
    const contractorName = nameMatch ? nameMatch[1].trim() : null;
    if (!contractorName) continue;

    const qty = extractFirstNumber(clause);
    if (!qty) continue;
    const item = guessItemAfterNumber(clause, qty.index, qty.length);
    if (!item) continue;

    // Prefer a rate within the same clause; otherwise the nearest
    // not-yet-used rate clause anywhere else in the utterance.
    let rateAmount = RATE_PER_UNIT.test(clause) ? findAmountPaise(clause) : null;
    let rateIdx = rateAmount !== null ? i : -1;
    if (rateAmount === null) {
      for (let j = 0; j < clauses.length; j++) {
        if (consumedRateIdx.has(j) || j === i || GAVE_WORK.test(clauses[j])) continue;
        if (RATE_PER_UNIT.test(clauses[j]) && RUPEE_WORD.test(clauses[j])) {
          const amt = findAmountPaise(clauses[j]);
          if (amt !== null) {
            rateAmount = amt;
            rateIdx = j;
            break;
          }
        }
      }
    }

    if (rateAmount === null) {
      // Required field missing — ask for it rather than discarding the order.
      results.push({
        type: "clarification_needed",
        field: "unitRatePaise",
        question: `What's the rate per ${item} for ${contractorName}?`,
        partial: { contractorName, item, quantity: qty.value },
        raw: fullText,
      });
      continue;
    }

    if (rateIdx >= 0) consumedRateIdx.add(rateIdx);
    results.push({
      type: "create_agreement",
      contractorName,
      item,
      quantity: qty.value,
      unitRatePaise: rateAmount,
      totalPaise: Math.round(rateAmount * qty.value),
      raw: fullText,
    });
  }

  return results;
}

function classifyClause(clause: string): VoiceIntent | null {
  const contractorQueryMatch = clause.match(/^(.+?)\s+(?:ka|ki|ke)\s+(?:kitna\s*)?bakaya/i) ?? clause.match(/how much does (.+?) owe/i);
  if (contractorQueryMatch) {
    return { type: "contractor_query", contractorName: contractorQueryMatch[1].trim(), raw: clause };
  }

  if (PENDING_WORK_QUERY.test(clause)) return { type: "pending_work_query", raw: clause };
  if (EARNINGS_QUERY.test(clause)) return { type: "earnings_query", raw: clause };
  if (EXPENSE_QUERY.test(clause)) return { type: "expense_query", category: classifyExpenseCategory(clause), raw: clause };
  if (BALANCE_QUERY.test(clause)) return { type: "balance_query", raw: clause };

  if (PAYMENT_REQUEST.test(clause)) {
    const nameMatch = clause.match(/^(.+?)\s+se\b/i);
    return { type: "payment_request", contractorName: nameMatch ? nameMatch[1].trim() : null, raw: clause };
  }

  if (REMINDER_WORD.test(clause)) {
    // Defaults to tomorrow ("kal"/"tomorrow" or otherwise unspecified).
    const dueInDays = TODAY_WORD.test(clause) ? 0 : 1;
    return { type: "reminder", message: clause, dueInDays, raw: clause };
  }

  if (SAVINGS_GOAL.test(clause)) {
    const n = extractFirstNumber(clause);
    const amount = findAmountPaise(clause) ?? (n ? rupeesToPaise(n.value) : null);
    if (amount !== null) {
      // Take the word immediately before "ke liye" / after "for", not
      // everything from the start of the clause (which would swallow the
      // amount and the words "bachat goal banao").
      const keLiye = clause.match(/(?:^|\s)([\w-]+)\s+ke\s+liye/i);
      const forMatch = clause.match(/\bfor\s+([a-zA-Z][\w\s]*)$/i);
      const name = (keLiye?.[1] ?? forMatch?.[1] ?? "Savings goal").trim();
      return { type: "savings_goal", name, targetPaise: amount, raw: clause };
    }
  }

  if (CORRECTION_WORD.test(clause) && RUPEE_WORD.test(clause) && RATE_STATED.test(clause)) {
    const amount = findAmountPaise(clause);
    if (amount !== null) return { type: "correction_mention", field: "unit_rate_paise", newRatePaise: amount, raw: clause };
  }

  if (RUPEE_WORD.test(clause) && (EXPENSE_GENERIC.test(clause) || EXPENSE_GROCERY.test(clause) || EXPENSE_FOOD.test(clause) || EXPENSE_TRANSPORT.test(clause) || EXPENSE_WORK.test(clause))) {
    const amount = findAmountPaise(clause);
    if (amount !== null) {
      return { type: "expense", amountPaise: amount, category: classifyExpenseCategory(clause) ?? "other", description: clause, raw: clause };
    }
  }

  if (HOURS.test(clause)) {
    const n = extractFirstNumber(clause);
    if (n) return { type: "work_hours", hours: n.value, raw: clause };
  }

  if (RUPEE_WORD.test(clause) && RATE_STATED.test(clause)) {
    const amount = findAmountPaise(clause);
    if (amount !== null) return { type: "rate_mention", ratePaise: amount, contractorName: extractLeadingContractorName(clause), raw: clause };
  }

  if (RUPEE_WORD.test(clause) && RECEIVED.test(clause)) {
    const amount = findAmountPaise(clause);
    if (amount !== null) return { type: "payment_amount", amountPaise: amount, contractorName: extractLeadingContractorName(clause), raw: clause };
  }

  if (DELIVERED.test(clause) && !RUPEE_WORD.test(clause)) {
    const n = extractFirstNumber(clause);
    if (n) {
      const item = guessItemAfterNumber(clause, n.index, n.length);
      return { type: "delivery", quantity: n.value, item, contractorName: extractLeadingContractorName(clause), raw: clause };
    }
  }

  return null;
}

export function parseUtterance(text: string): VoiceIntent[] {
  const trimmed = text.trim();
  if (!trimmed) return [{ type: "unrecognized", raw: text }];

  const clauses = splitClauses(trimmed);
  const agreementIntents = tryParseAgreements(trimmed, clauses);
  if (agreementIntents.length > 0) return agreementIntents;

  const intents: VoiceIntent[] = [];
  for (const clause of clauses) {
    const intent = classifyClause(clause);
    intents.push(intent ?? { type: "unrecognized", raw: clause });
  }
  return intents.length > 0 ? intents : [{ type: "unrecognized", raw: trimmed }];
}

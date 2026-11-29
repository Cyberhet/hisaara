import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { parseUtterance, VoiceIntent } from "@/lib/parser";
import {
  aggregateOutstanding,
  findAgreementByContractorName,
  findBestOpenAgreementMatch,
  getLedger,
  getMostRecentAgreement,
  listAgreementsForWorker,
} from "@/lib/repo/agreements";
import { getContractor } from "@/lib/repo/contractors";
import { sumAllExpenses, sumExpensesByCategory } from "@/lib/repo/expenses";
import { formatPaise } from "@/lib/money";
import { parseBody } from "@/lib/api";
import { voiceParseSchema } from "@/lib/validation";

type EnrichedIntent = { intent: VoiceIntent; matchedAgreementId: string | null; answer?: string };

function matchForReference(workerId: string, contractorName: string | null, item: string | null): string | null {
  if (contractorName) {
    const byName = findAgreementByContractorName(workerId, contractorName);
    if (byName) return byName.id;
  }
  return findBestOpenAgreementMatch(workerId, item)?.id ?? null;
}

// Voice input NEVER mutates state here — it only resolves each utterance
// into a confirmable proposal (plus a matched agreement where one can be
// inferred, e.g. by contractor name or "most recent open agreement" when
// the utterance uses a bare pronoun). The client shows these and the user
// must explicitly confirm before anything is written, per the
// "confirmation before financial mutations" requirement.
export async function POST(req: Request) {
  const parsed = await parseBody(req, voiceParseSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();

  const intents = parseUtterance(parsed.data.transcript);
  const enriched: EnrichedIntent[] = intents.map((intent) => {
    if (intent.type === "delivery") {
      return { intent, matchedAgreementId: matchForReference(workerId, intent.contractorName, intent.item) };
    }
    if (intent.type === "payment_amount" || intent.type === "rate_mention") {
      return { intent, matchedAgreementId: matchForReference(workerId, intent.contractorName, null) };
    }
    if (intent.type === "payment_request") {
      return { intent, matchedAgreementId: matchForReference(workerId, intent.contractorName, null) };
    }
    if (intent.type === "correction_mention") {
      const match = getMostRecentAgreement(workerId);
      return { intent, matchedAgreementId: match?.id ?? null };
    }
    if (intent.type === "balance_query") {
      const { totalOutstandingPaise, breakdown } = aggregateOutstanding(workerId);
      const spoken =
        breakdown.length === 0
          ? "You have no agreements yet."
          : `You have ${formatPaise(totalOutstandingPaise)} outstanding across ${breakdown.length} agreement${breakdown.length === 1 ? "" : "s"}.`;
      return { intent, matchedAgreementId: null, answer: spoken };
    }
    if (intent.type === "earnings_query") {
      const gross = listAgreementsForWorker(workerId).reduce((sum, a) => sum + getLedger(a.id).earnedPaise, 0);
      return { intent, matchedAgreementId: null, answer: `You've earned ${formatPaise(gross)} so far.` };
    }
    if (intent.type === "expense_query") {
      const total = intent.category ? sumExpensesByCategory(workerId, intent.category) : sumAllExpenses(workerId);
      const label = intent.category ? `on ${intent.category}` : "in total";
      return { intent, matchedAgreementId: null, answer: `You've spent ${formatPaise(total)} ${label}.` };
    }
    if (intent.type === "pending_work_query") {
      const pending = listAgreementsForWorker(workerId).filter((a) => a.delivered_quantity < a.quantity);
      const spoken =
        pending.length === 0
          ? "You have no pending work."
          : `You have ${pending.length} pending order${pending.length === 1 ? "" : "s"}: ` +
            pending.map((a) => `${a.quantity - a.delivered_quantity} ${a.item}`).join(", ") +
            ".";
      return { intent, matchedAgreementId: null, answer: spoken };
    }
    if (intent.type === "contractor_query") {
      const agreement = findAgreementByContractorName(workerId, intent.contractorName);
      if (!agreement) return { intent, matchedAgreementId: null, answer: `I couldn't find any agreement with ${intent.contractorName}.` };
      const contractor = getContractor(agreement.contractor_id);
      const outstanding = listAgreementsForWorker(workerId)
        .filter((a) => a.contractor_id === agreement.contractor_id)
        .reduce((sum, a) => sum + Math.max(0, getLedger(a.id).outstandingPaise), 0);
      return {
        intent,
        matchedAgreementId: agreement.id,
        answer: outstanding > 0 ? `${contractor?.name ?? intent.contractorName} owes you ${formatPaise(outstanding)}.` : `${contractor?.name ?? intent.contractorName} has no outstanding balance.`,
      };
    }
    return { intent, matchedAgreementId: null };
  });

  return NextResponse.json({ results: enriched });
}

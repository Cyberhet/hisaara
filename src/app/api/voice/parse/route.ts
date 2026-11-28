import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { parseUtterance, VoiceIntent } from "@/lib/parser";
import { aggregateOutstanding, findBestOpenAgreementMatch } from "@/lib/repo/agreements";
import { formatPaise } from "@/lib/money";
import { parseBody } from "@/lib/api";
import { voiceParseSchema } from "@/lib/validation";

type EnrichedIntent = { intent: VoiceIntent; matchedAgreementId: string | null; answer?: string };

// Voice input NEVER mutates state here — it only resolves each utterance
// into a confirmable proposal (plus a matched agreement where one can be
// inferred). The client shows these and the user must explicitly confirm
// before anything is written, per the "confirmation before financial
// mutations" requirement.
export async function POST(req: Request) {
  const parsed = await parseBody(req, voiceParseSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();

  const intents = parseUtterance(parsed.data.transcript);
  const enriched: EnrichedIntent[] = intents.map((intent) => {
    if (intent.type === "delivery") {
      const match = findBestOpenAgreementMatch(workerId, intent.item);
      return { intent, matchedAgreementId: match?.id ?? null };
    }
    if (intent.type === "payment_amount" || intent.type === "rate_mention") {
      const match = findBestOpenAgreementMatch(workerId, null);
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
    return { intent, matchedAgreementId: null };
  });

  return NextResponse.json({ results: enriched });
}

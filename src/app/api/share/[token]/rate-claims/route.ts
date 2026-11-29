import { NextResponse } from "next/server";
import { getAgreementByShareToken, recordRateClaim } from "@/lib/repo/agreements";
import { parseBody, notFound } from "@/lib/api";
import { rateClaimSchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const parsed = await parseBody(req, rateClaimSchema);
  if ("error" in parsed) return parsed.error;
  const agreement = getAgreementByShareToken(token);
  if (!agreement) return notFound("Link not found or expired");

  const result = withIdempotency(`rate-claim:${agreement.id}:contractor`, parsed.data.idempotencyKey, () => ({
    claim: recordRateClaim({
      agreementId: agreement.id,
      claimedBy: "contractor",
      claimedRatePaise: parsed.data.claimedRatePaise,
      note: parsed.data.note,
    }),
  }));
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

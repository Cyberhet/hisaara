import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, recordPaymentClaim } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { paymentClaimSchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, paymentClaimSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();

  const result = withIdempotency(`payment-claim:${id}:worker`, parsed.data.idempotencyKey, () => ({
    claim: recordPaymentClaim({ agreementId: id, claimedBy: "worker", claimedAmountPaise: parsed.data.claimedAmountPaise, note: parsed.data.note }),
  }));
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

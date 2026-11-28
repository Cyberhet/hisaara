import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, recordPaymentClaim } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { paymentClaimSchema } from "@/lib/validation";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, paymentClaimSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();

  const claim = recordPaymentClaim({ agreementId: id, claimedBy: "worker", claimedAmountPaise: parsed.data.claimedAmountPaise, note: parsed.data.note });
  return NextResponse.json({ claim }, { status: 201 });
}

import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, getPaymentClaim, resolvePaymentClaim } from "@/lib/repo/agreements";
import { notFound, unauthorized } from "@/lib/api";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workerId = await getWorkerId();
  const claim = getPaymentClaim(id);
  if (!claim) return notFound();
  const agreement = getAgreement(claim.agreement_id);
  if (!agreement || agreement.worker_id !== workerId) return unauthorized();

  resolvePaymentClaim(id);
  return NextResponse.json({ ok: true });
}

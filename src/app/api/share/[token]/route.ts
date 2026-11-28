import { NextResponse } from "next/server";
import { getAgreementByShareToken, getLedger, getWorkFingerprint, listPayments } from "@/lib/repo/agreements";
import { getContractor } from "@/lib/repo/contractors";
import { getWorker } from "@/lib/repo/workers";
import { notFound } from "@/lib/api";

// Public, token-scoped — no login. Anyone with the link can view this one agreement.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const agreement = getAgreementByShareToken(token);
  if (!agreement) return notFound("Link not found or expired");

  const worker = getWorker(agreement.worker_id);
  return NextResponse.json({
    agreement,
    contractor: getContractor(agreement.contractor_id),
    workerName: worker?.name ?? "Worker",
    ledger: getLedger(agreement.id),
    timeline: getWorkFingerprint(agreement.id),
    payments: listPayments(agreement.id),
  });
}

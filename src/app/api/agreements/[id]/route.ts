import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, getLedger, getWorkFingerprint, listPayments } from "@/lib/repo/agreements";
import { getContractor } from "@/lib/repo/contractors";
import { notFound, unauthorized } from "@/lib/api";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();

  return NextResponse.json({
    agreement,
    contractor: getContractor(agreement.contractor_id),
    ledger: getLedger(id),
    timeline: getWorkFingerprint(id),
    payments: listPayments(id),
  });
}

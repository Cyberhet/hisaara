import { NextResponse } from "next/server";
import { getAgreement, getPaymentByReceiptToken } from "@/lib/repo/agreements";
import { getContractor } from "@/lib/repo/contractors";
import { getWorker } from "@/lib/repo/workers";
import { notFound } from "@/lib/api";

// Public verification page — proves a specific payment was recorded and by
// whom, nothing more. Never implies the payment itself is "proven" beyond
// its recorded/acknowledged status. The response is a deliberately narrow
// view: it must not expose the agreement's share_token or receipt_token.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const receipt = getPaymentByReceiptToken(token);
  if (!receipt) return notFound("Receipt not found");

  const agreement = getAgreement(receipt.payment.agreement_id)!;
  const contractor = getContractor(agreement.contractor_id);
  const worker = getWorker(agreement.worker_id);
  return NextResponse.json({
    payment: receipt.payment,
    item: receipt.item,
    workerName: worker?.name ?? "Worker",
    contractorName: contractor?.name ?? "Contractor",
  });
}

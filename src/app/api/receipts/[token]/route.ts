import { NextResponse } from "next/server";
import { getPaymentByReceiptToken } from "@/lib/repo/agreements";
import { getContractor } from "@/lib/repo/contractors";
import { getWorker } from "@/lib/repo/workers";
import { notFound } from "@/lib/api";

// Public verification page — proves a specific payment was recorded and by
// whom, nothing more. Never implies the payment itself is "proven" beyond
// its recorded/acknowledged status.
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const payment = getPaymentByReceiptToken(token);
  if (!payment) return notFound("Receipt not found");

  const contractor = getContractor(payment.agreement.contractor_id);
  const worker = getWorker(payment.agreement.worker_id);
  return NextResponse.json({
    payment,
    item: payment.agreement.item,
    workerName: worker?.name ?? "Worker",
    contractorName: contractor?.name ?? "Contractor",
  });
}

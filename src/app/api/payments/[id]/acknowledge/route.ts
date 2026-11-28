import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { acknowledgePayment, getAgreement, getPayment } from "@/lib/repo/agreements";
import { notFound, unauthorized } from "@/lib/api";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workerId = await getWorkerId();
  const payment = getPayment(id);
  if (!payment) return notFound();
  const agreement = getAgreement(payment.agreement_id);
  if (!agreement || agreement.worker_id !== workerId) return unauthorized();

  const updated = acknowledgePayment(id, "worker");
  return NextResponse.json({ payment: updated });
}

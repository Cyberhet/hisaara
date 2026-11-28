import { NextResponse } from "next/server";
import { acknowledgePayment, getAgreementByShareToken, getPayment } from "@/lib/repo/agreements";
import { notFound } from "@/lib/api";

export async function POST(_req: Request, { params }: { params: Promise<{ token: string; paymentId: string }> }) {
  const { token, paymentId } = await params;
  const agreement = getAgreementByShareToken(token);
  if (!agreement) return notFound("Link not found or expired");
  const payment = getPayment(paymentId);
  if (!payment || payment.agreement_id !== agreement.id) return notFound();

  const updated = acknowledgePayment(paymentId, "contractor");
  return NextResponse.json({ payment: updated });
}

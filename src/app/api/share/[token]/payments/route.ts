import { NextResponse } from "next/server";
import { checkDuplicatePayment, getAgreementByShareToken, recordPayment } from "@/lib/repo/agreements";
import { parseBody, notFound } from "@/lib/api";
import { paymentSchema } from "@/lib/validation";

// Contractor independently records a payment they made — this is how the
// demo's "independently acknowledge settlement" step is satisfied: the
// worker records it on their side, the contractor confirms it here.
export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const parsed = await parseBody(req, paymentSchema);
  if ("error" in parsed) return parsed.error;
  const agreement = getAgreementByShareToken(token);
  if (!agreement) return notFound("Link not found or expired");

  const duplicateOf = checkDuplicatePayment(agreement.id, parsed.data.amountPaise);
  const payment = recordPayment({
    agreementId: agreement.id,
    amountPaise: parsed.data.amountPaise,
    method: parsed.data.method,
    kind: parsed.data.kind,
    recordedBy: "contractor",
  });
  return NextResponse.json({ payment, possibleDuplicateOf: duplicateOf?.id ?? null }, { status: 201 });
}

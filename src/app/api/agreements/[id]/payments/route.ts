import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { checkDuplicatePayment, getAgreement, listPayments, recordPayment } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { paymentSchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();
  return NextResponse.json({ payments: listPayments(id) });
}

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, paymentSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();

  const result = withIdempotency(`payment:worker:${id}`, parsed.data.idempotencyKey, () => {
    const duplicateOf = checkDuplicatePayment(id, parsed.data.amountPaise);
    const payment = recordPayment({
      agreementId: id,
      amountPaise: parsed.data.amountPaise,
      method: parsed.data.method,
      kind: parsed.data.kind,
      recordedBy: "worker",
    });
    return { payment, possibleDuplicateOf: duplicateOf?.id ?? null };
  });
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

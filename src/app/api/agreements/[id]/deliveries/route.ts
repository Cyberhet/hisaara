import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, recordDelivery } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { deliverySchema } from "@/lib/validation";
import { getIdempotentResponse, saveIdempotentResponse } from "@/lib/repo/idempotency";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, deliverySchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();

  const cached = getIdempotentResponse(parsed.data.idempotencyKey);
  if (cached) return NextResponse.json(cached);

  const updated = recordDelivery({ agreementId: id, quantity: parsed.data.quantity, note: parsed.data.note, actor: "worker" });
  const response = { agreement: updated };
  saveIdempotentResponse(parsed.data.idempotencyKey, response);
  return NextResponse.json(response, { status: 201 });
}

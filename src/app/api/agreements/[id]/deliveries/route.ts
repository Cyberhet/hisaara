import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, recordDelivery } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { deliverySchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, deliverySchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();

  let result;
  try {
    result = withIdempotency(`delivery:${id}:${workerId}`, parsed.data.idempotencyKey, () => {
      const updated = recordDelivery({ agreementId: id, quantity: parsed.data.quantity, note: parsed.data.note, actor: "worker" });
      return { agreement: updated };
    });
  } catch (error) {
    if (error instanceof Error && error.message === "quantity_exceeded") {
      return NextResponse.json({ error: "Delivery exceeds the agreed quantity" }, { status: 409 });
    }
    throw error;
  }
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

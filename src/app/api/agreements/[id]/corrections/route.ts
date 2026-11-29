import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, suggestCorrection } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { correctionSchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, correctionSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();

  const oldValue = String(agreement[parsed.data.field as keyof typeof agreement] ?? "");
  let result;
  try {
    result = withIdempotency(`correction:suggest:${id}:worker`, parsed.data.idempotencyKey, () => ({
      correction: suggestCorrection({
        agreementId: id,
        suggestedBy: "worker",
        field: parsed.data.field,
        oldValue,
        newValue: parsed.data.newValue,
        reason: parsed.data.reason,
      }),
    }));
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_correction_value") {
      return NextResponse.json({ error: "Invalid value for this field" }, { status: 400 });
    }
    throw error;
  }
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, selfCorrect } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { selfCorrectSchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

// A worker fixing their own just-created entry — applies immediately
// (unlike /corrections, which a contractor suggests and the worker must
// separately review before it takes effect).
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, selfCorrectSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();

  let result;
  try {
    result = withIdempotency(`self-correct:${id}:${workerId}`, parsed.data.idempotencyKey, () => ({
      agreement: selfCorrect(id, parsed.data.field, parsed.data.newValue),
    }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "invalid_correction_value") {
      return NextResponse.json({ error: "Invalid value for this field" }, { status: 400 });
    }
    if (message === "agreement_locked") {
      return NextResponse.json({ error: "This agreement now requires a reviewable correction" }, { status: 409 });
    }
    throw error;
  }
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

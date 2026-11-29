import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, getCorrection, resolveCorrection } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { resolveCorrectionSchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, resolveCorrectionSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const correction = getCorrection(id);
  if (!correction) return notFound();
  const agreement = getAgreement(correction.agreement_id);
  if (!agreement || agreement.worker_id !== workerId) return unauthorized();

  let result;
  try {
    result = withIdempotency(`correction:resolve:${id}:${workerId}`, parsed.data.idempotencyKey, () => ({
      correction: resolveCorrection(id, parsed.data.apply, "worker"),
    }));
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "correction_not_pending" || message === "stale_correction") {
      return NextResponse.json({ error: "Correction is no longer pending" }, { status: 409 });
    }
    if (message === "invalid_correction_value") {
      return NextResponse.json({ error: "Invalid value for this field" }, { status: 400 });
    }
    throw error;
  }
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

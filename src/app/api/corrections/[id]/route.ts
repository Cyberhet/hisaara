import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, getCorrection, resolveCorrection } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { resolveCorrectionSchema } from "@/lib/validation";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, resolveCorrectionSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const correction = getCorrection(id);
  if (!correction) return notFound();
  const agreement = getAgreement(correction.agreement_id);
  if (!agreement || agreement.worker_id !== workerId) return unauthorized();

  const updated = resolveCorrection(id, parsed.data.apply, "worker");
  return NextResponse.json({ correction: updated });
}

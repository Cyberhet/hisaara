import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, suggestCorrection } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { correctionSchema } from "@/lib/validation";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, correctionSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();

  const oldValue = String(agreement[parsed.data.field as keyof typeof agreement] ?? "");
  const correction = suggestCorrection({
    agreementId: id,
    suggestedBy: "worker",
    field: parsed.data.field,
    oldValue,
    newValue: parsed.data.newValue,
    reason: parsed.data.reason,
  });
  return NextResponse.json({ correction }, { status: 201 });
}

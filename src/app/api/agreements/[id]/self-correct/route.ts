import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, selfCorrect } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { selfCorrectSchema } from "@/lib/validation";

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

  const updated = selfCorrect(id, parsed.data.field, parsed.data.newValue);
  return NextResponse.json({ agreement: updated });
}

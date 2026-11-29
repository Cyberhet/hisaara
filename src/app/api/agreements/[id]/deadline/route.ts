import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement, setAgreementDeadline } from "@/lib/repo/agreements";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { deadlineSchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, deadlineSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const agreement = getAgreement(id);
  if (!agreement) return notFound();
  if (agreement.worker_id !== workerId) return unauthorized();

  const result = withIdempotency(`deadline:${id}:${workerId}`, parsed.data.idempotencyKey, () => ({
    agreement: setAgreementDeadline(id, parsed.data.dueAt),
  }));
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

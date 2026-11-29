import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { contributeToGoal, getSavingsGoal } from "@/lib/repo/savings";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { contributionSchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const parsed = await parseBody(req, contributionSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const goal = getSavingsGoal(id);
  if (!goal) return notFound();
  if (goal.worker_id !== workerId) return unauthorized();

  const result = withIdempotency(`contribution:${id}:${workerId}`, parsed.data.idempotencyKey, () => {
    contributeToGoal(id, parsed.data.amountPaise);
    return { ok: true };
  });
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

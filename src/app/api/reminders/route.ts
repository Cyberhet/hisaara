import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getAgreement } from "@/lib/repo/agreements";
import { createReminder, listReminders } from "@/lib/repo/reminders";
import { parseBody, notFound, unauthorized } from "@/lib/api";
import { normalizeDueAt, reminderSchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

export async function GET() {
  const workerId = await getWorkerId();
  return NextResponse.json({ reminders: listReminders(workerId) });
}

export async function POST(req: Request) {
  const parsed = await parseBody(req, reminderSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  if (parsed.data.agreementId) {
    const agreement = getAgreement(parsed.data.agreementId);
    if (!agreement) return notFound();
    // A reminder may only be linked to the caller's own agreement.
    if (agreement.worker_id !== workerId) return unauthorized();
  }
  let result;
  try {
    result = withIdempotency(`reminder:${workerId}`, parsed.data.idempotencyKey, () => {
      const reminder = createReminder(
        workerId,
        parsed.data.message,
        normalizeDueAt(parsed.data.dueAt),
        parsed.data.agreementId ?? null
      );
      return { reminder };
    });
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_due_at") {
      return NextResponse.json({ error: "Invalid due date" }, { status: 400 });
    }
    throw error;
  }
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

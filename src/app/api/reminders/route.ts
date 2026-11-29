import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { createReminder, listReminders } from "@/lib/repo/reminders";
import { parseBody } from "@/lib/api";
import { reminderSchema } from "@/lib/validation";

export async function GET() {
  const workerId = await getWorkerId();
  return NextResponse.json({ reminders: listReminders(workerId) });
}

export async function POST(req: Request) {
  const parsed = await parseBody(req, reminderSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const reminder = createReminder(workerId, parsed.data.message, parsed.data.dueAt, parsed.data.agreementId);
  return NextResponse.json({ reminder }, { status: 201 });
}

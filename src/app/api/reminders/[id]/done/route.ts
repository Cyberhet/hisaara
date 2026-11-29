import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getReminder, markReminderDone } from "@/lib/repo/reminders";
import { notFound, unauthorized } from "@/lib/api";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workerId = await getWorkerId();
  const reminder = getReminder(id);
  if (!reminder) return notFound();
  if (reminder.worker_id !== workerId) return unauthorized();

  markReminderDone(id);
  return NextResponse.json({ ok: true });
}

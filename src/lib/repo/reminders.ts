import { getDb } from "@/lib/db";
import { newId } from "@/lib/ids";

export interface Reminder {
  id: string;
  worker_id: string;
  agreement_id: string | null;
  message: string;
  due_at: string;
  done_at: string | null;
  created_at: string;
}

export function createReminder(workerId: string, message: string, dueAt: string, agreementId?: string | null): Reminder {
  const id = newId();
  getDb()
    .prepare("INSERT INTO reminders (id, worker_id, agreement_id, message, due_at) VALUES (?, ?, ?, ?, ?)")
    .run(id, workerId, agreementId ?? null, message, dueAt);
  return getDb().prepare("SELECT * FROM reminders WHERE id = ?").get(id) as Reminder;
}

export function listReminders(workerId: string): Reminder[] {
  return getDb().prepare("SELECT * FROM reminders WHERE worker_id = ? ORDER BY due_at ASC").all(workerId) as Reminder[];
}

export function getReminder(id: string): Reminder | undefined {
  return getDb().prepare("SELECT * FROM reminders WHERE id = ?").get(id) as Reminder | undefined;
}

export function markReminderDone(id: string): void {
  getDb().prepare("UPDATE reminders SET done_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(id);
}

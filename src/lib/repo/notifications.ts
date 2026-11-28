import { getDb } from "@/lib/db";
import { newId } from "@/lib/ids";

export interface Notification {
  id: string;
  worker_id: string;
  type: string;
  message: string;
  agreement_id: string | null;
  read_at: string | null;
  created_at: string;
}

export function createNotification(workerId: string, type: string, message: string, agreementId?: string | null): Notification {
  const id = newId();
  getDb()
    .prepare("INSERT INTO notifications (id, worker_id, type, message, agreement_id) VALUES (?, ?, ?, ?, ?)")
    .run(id, workerId, type, message, agreementId ?? null);
  return getDb().prepare("SELECT * FROM notifications WHERE id = ?").get(id) as Notification;
}

export function listNotifications(workerId: string): Notification[] {
  return getDb().prepare("SELECT * FROM notifications WHERE worker_id = ? ORDER BY created_at DESC").all(workerId) as Notification[];
}

export function getNotification(id: string): Notification | undefined {
  return getDb().prepare("SELECT * FROM notifications WHERE id = ?").get(id) as Notification | undefined;
}

export function markNotificationRead(id: string): void {
  getDb().prepare("UPDATE notifications SET read_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = ?").run(id);
}

export function unreadCount(workerId: string): number {
  const row = getDb().prepare("SELECT COUNT(*) as c FROM notifications WHERE worker_id = ? AND read_at IS NULL").get(workerId) as { c: number };
  return row.c;
}

import { getDb } from "@/lib/db";
import { newId } from "@/lib/ids";

export interface WorkSession {
  id: string;
  worker_id: string;
  hours: number;
  occurred_at: string;
  created_at: string;
}

export function createWorkSession(workerId: string, hours: number, occurredAt?: string): WorkSession {
  const id = newId();
  getDb()
    .prepare("INSERT INTO work_sessions (id, worker_id, hours, occurred_at) VALUES (?, ?, ?, ?)")
    .run(id, workerId, hours, occurredAt ?? new Date().toISOString());
  return getDb().prepare("SELECT * FROM work_sessions WHERE id = ?").get(id) as WorkSession;
}

export function totalHours(workerId: string, sinceIso?: string): number {
  const row = sinceIso
    ? (getDb().prepare("SELECT COALESCE(SUM(hours),0) as total FROM work_sessions WHERE worker_id = ? AND occurred_at >= ?").get(workerId, sinceIso) as { total: number })
    : (getDb().prepare("SELECT COALESCE(SUM(hours),0) as total FROM work_sessions WHERE worker_id = ?").get(workerId) as { total: number });
  return row.total;
}

export function listWorkSessions(workerId: string): WorkSession[] {
  return getDb().prepare("SELECT * FROM work_sessions WHERE worker_id = ? ORDER BY occurred_at DESC").all(workerId) as WorkSession[];
}

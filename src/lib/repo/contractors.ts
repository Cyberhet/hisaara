import { getDb } from "@/lib/db";
import { newId } from "@/lib/ids";

export interface Contractor {
  id: string;
  worker_id: string;
  name: string;
  phone: string | null;
  created_at: string;
}

export function findOrCreateContractor(workerId: string, name: string, phone: string | null): Contractor {
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM contractors WHERE worker_id = ? AND name = ? COLLATE NOCASE ORDER BY created_at DESC LIMIT 1")
    .get(workerId, name) as Contractor | undefined;
  if (existing) {
    if (phone && !existing.phone) {
      db.prepare("UPDATE contractors SET phone = ? WHERE id = ?").run(phone, existing.id);
      return { ...existing, phone };
    }
    return existing;
  }
  const id = newId();
  db.prepare("INSERT INTO contractors (id, worker_id, name, phone) VALUES (?, ?, ?, ?)").run(id, workerId, name, phone);
  return db.prepare("SELECT * FROM contractors WHERE id = ?").get(id) as Contractor;
}

export function getContractor(id: string): Contractor | undefined {
  return getDb().prepare("SELECT * FROM contractors WHERE id = ?").get(id) as Contractor | undefined;
}

export function listContractorsForWorker(workerId: string): Contractor[] {
  return getDb().prepare("SELECT * FROM contractors WHERE worker_id = ? ORDER BY created_at DESC").all(workerId) as Contractor[];
}

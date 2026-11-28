import { getDb } from "@/lib/db";

export interface Worker {
  id: string;
  name: string;
  phone: string | null;
  language: string;
  upi_vpa: string | null;
  created_at: string;
}

export function getWorker(id: string): Worker | undefined {
  return getDb().prepare("SELECT * FROM workers WHERE id = ?").get(id) as Worker | undefined;
}

export function upsertWorker(id: string, name: string, phone: string | null, language: string): Worker {
  const db = getDb();
  const existing = getWorker(id);
  if (existing) {
    db.prepare("UPDATE workers SET name = ?, phone = ?, language = ? WHERE id = ?").run(name, phone, language, id);
  } else {
    db.prepare("INSERT INTO workers (id, name, phone, language) VALUES (?, ?, ?, ?)").run(id, name, phone, language);
  }
  return getWorker(id)!;
}

export function setWorkerUpi(id: string, upiVpa: string): void {
  getDb().prepare("UPDATE workers SET upi_vpa = ? WHERE id = ?").run(upiVpa, id);
}

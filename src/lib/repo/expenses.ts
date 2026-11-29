import { getDb } from "@/lib/db";
import { newId } from "@/lib/ids";

export interface Expense {
  id: string;
  worker_id: string;
  category: string;
  amount_paise: number;
  description: string | null;
  occurred_at: string;
  created_at: string;
}

export function createExpense(workerId: string, category: string, amountPaise: number, description: string | null, occurredAt?: string): Expense {
  const id = newId();
  const occurred = occurredAt ?? new Date().toISOString();
  getDb()
    .prepare("INSERT INTO expenses (id, worker_id, category, amount_paise, description, occurred_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(id, workerId, category, amountPaise, description, occurred);
  return getDb().prepare("SELECT * FROM expenses WHERE id = ?").get(id) as Expense;
}

export function listExpenses(workerId: string): Expense[] {
  return getDb().prepare("SELECT * FROM expenses WHERE worker_id = ? ORDER BY occurred_at DESC").all(workerId) as Expense[];
}

export function sumExpensesByCategory(workerId: string, category: string, sinceIso?: string): number {
  const row = sinceIso
    ? (getDb()
        .prepare("SELECT COALESCE(SUM(amount_paise),0) as total FROM expenses WHERE worker_id = ? AND category = ? AND occurred_at >= ?")
        .get(workerId, category, sinceIso) as { total: number })
    : (getDb()
        .prepare("SELECT COALESCE(SUM(amount_paise),0) as total FROM expenses WHERE worker_id = ? AND category = ?")
        .get(workerId, category) as { total: number });
  return row.total;
}

export function sumAllExpenses(workerId: string): number {
  const row = getDb().prepare("SELECT COALESCE(SUM(amount_paise),0) as total FROM expenses WHERE worker_id = ?").get(workerId) as { total: number };
  return row.total;
}

export function monthlyInsights(workerId: string) {
  const rows = getDb()
    .prepare(
      `SELECT category, strftime('%Y-%m', occurred_at) as month, SUM(amount_paise) as total
       FROM expenses WHERE worker_id = ? GROUP BY category, month ORDER BY month DESC`
    )
    .all(workerId) as { category: string; month: string; total: number }[];
  return rows;
}

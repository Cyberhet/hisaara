import { getDb } from "@/lib/db";
import { newId } from "@/lib/ids";

export interface SavingsGoal {
  id: string;
  worker_id: string;
  name: string;
  target_paise: number;
  created_at: string;
}

export interface Budget {
  id: string;
  worker_id: string;
  category: string;
  monthly_limit_paise: number;
  created_at: string;
}

export function createSavingsGoal(workerId: string, name: string, targetPaise: number): SavingsGoal {
  const id = newId();
  getDb().prepare("INSERT INTO savings_goals (id, worker_id, name, target_paise) VALUES (?, ?, ?, ?)").run(id, workerId, name, targetPaise);
  return getDb().prepare("SELECT * FROM savings_goals WHERE id = ?").get(id) as SavingsGoal;
}

export function listSavingsGoals(workerId: string) {
  const db = getDb();
  const goals = db.prepare("SELECT * FROM savings_goals WHERE worker_id = ? ORDER BY created_at DESC").all(workerId) as SavingsGoal[];
  return goals.map((goal) => {
    const row = db.prepare("SELECT COALESCE(SUM(amount_paise),0) as total FROM savings_contributions WHERE goal_id = ?").get(goal.id) as { total: number };
    return { ...goal, savedPaise: row.total };
  });
}

export function getSavingsGoal(id: string): SavingsGoal | undefined {
  return getDb().prepare("SELECT * FROM savings_goals WHERE id = ?").get(id) as SavingsGoal | undefined;
}

export function contributeToGoal(goalId: string, amountPaise: number): void {
  getDb().prepare("INSERT INTO savings_contributions (id, goal_id, amount_paise) VALUES (?, ?, ?)").run(newId(), goalId, amountPaise);
}

export function createBudget(workerId: string, category: string, monthlyLimitPaise: number): Budget {
  const id = newId();
  getDb().prepare("INSERT INTO budgets (id, worker_id, category, monthly_limit_paise) VALUES (?, ?, ?, ?)").run(id, workerId, category, monthlyLimitPaise);
  return getDb().prepare("SELECT * FROM budgets WHERE id = ?").get(id) as Budget;
}

export function listBudgets(workerId: string): Budget[] {
  return getDb().prepare("SELECT * FROM budgets WHERE worker_id = ? ORDER BY created_at DESC").all(workerId) as Budget[];
}

"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { Button, Card, EmptyState, PageHeader } from "@/components/ui";

interface Goal {
  id: string;
  name: string;
  target_paise: number;
  savedPaise: number;
}

interface Budget {
  id: string;
  category: string;
  monthly_limit_paise: number;
}

interface Expense {
  category: string;
  amount_paise: number;
  occurred_at: string;
}

const CATEGORIES = ["work", "groceries", "food", "transport", "other"] as const;

export default function SavingsPage() {
  const [goals, setGoals] = useState<Goal[] | null>(null);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [budgets, setBudgets] = useState<Budget[] | null>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [budgetCategory, setBudgetCategory] = useState<string>("work");
  const [budgetLimit, setBudgetLimit] = useState("");
  const [error, setError] = useState("");

  function load() {
    api<{ goals: Goal[] }>("/api/savings/goals").then((r) => setGoals(r.goals));
    api<{ budgets: Budget[] }>("/api/budgets").then((r) => setBudgets(r.budgets));
    api<{ expenses: Expense[] }>("/api/expenses").then((r) => setExpenses(r.expenses));
  }
  useEffect(load, []);

  async function createBudget(e: React.FormEvent) {
    e.preventDefault();
    await api("/api/budgets", { method: "POST", body: JSON.stringify({ category: budgetCategory, monthlyLimitPaise: rupeesToPaise(Number(budgetLimit)) }) });
    setBudgetLimit("");
    load();
  }

  const thisMonth = new Date().toISOString().slice(0, 7);
  function spentThisMonth(category: string): number {
    return expenses.filter((e) => e.category === category && e.occurred_at.slice(0, 7) === thisMonth).reduce((sum, e) => sum + e.amount_paise, 0);
  }

  async function createGoal(e: React.FormEvent) {
    e.preventDefault();
    await api("/api/savings/goals", { method: "POST", body: JSON.stringify({ name, targetPaise: rupeesToPaise(Number(target)) }) });
    setName("");
    setTarget("");
    load();
  }

  async function contribute(goalId: string) {
    const amount = window.prompt("How much did you save? (₹)");
    if (!amount) return;
    const rupees = Number(amount);
    if (!Number.isFinite(rupees) || rupees <= 0) {
      setError("Enter a positive amount in rupees.");
      return;
    }
    try {
      setError("");
      await api(`/api/savings/goals/${goalId}/contributions`, { method: "POST", body: JSON.stringify({ amountPaise: rupeesToPaise(rupees) }) });
      load();
    } catch {
      setError("Could not record that contribution. Try again.");
    }
  }

  return (
    <div>
      <PageHeader title="Savings" subtitle="Goals and progress" />
      {error && <p className="px-5 pb-2 text-sm text-red-700" role="alert">{error}</p>}
      <div className="space-y-5 px-5">
        <Card>
          <form onSubmit={createGoal} className="flex gap-2">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Goal name" className="flex-1 rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm" />
            <input type="number" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Target ₹" className="w-28 rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm" />
            <Button disabled={!name || !target}>Add</Button>
          </form>
        </Card>

        {!goals || goals.length === 0 ? (
          <EmptyState title="No savings goals yet" />
        ) : (
          <div className="space-y-3">
            {goals.map((g) => {
              const pct = Math.min(100, Math.round((g.savedPaise / g.target_paise) * 100));
              return (
                <Card key={g.id}>
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-ink">{g.name}</p>
                    <button onClick={() => contribute(g.id)} className="text-xs font-medium text-emerald">
                      + Add savings
                    </button>
                  </div>
                  <p className="mt-1 text-sm text-ink-soft">
                    {formatPaise(g.savedPaise)} of {formatPaise(g.target_paise)}
                  </p>
                  <div className="mt-2 h-2 rounded-full bg-sage">
                    <div className="h-2 rounded-full bg-emerald" style={{ width: `${pct}%` }} />
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        <div>
          <h2 className="mb-2 font-display text-lg font-semibold text-ink">Budgets</h2>
          <Card className="mb-3">
            <form onSubmit={createBudget} className="flex gap-2">
              <select value={budgetCategory} onChange={(e) => setBudgetCategory(e.target.value)} className="rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm capitalize">
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={budgetLimit}
                onChange={(e) => setBudgetLimit(e.target.value)}
                placeholder="Monthly limit ₹"
                className="flex-1 rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm"
              />
              <Button disabled={!budgetLimit}>Add</Button>
            </form>
          </Card>

          {!budgets || budgets.length === 0 ? (
            <EmptyState title="No budgets set" body="Set a monthly limit per category to track overspending." />
          ) : (
            <div className="space-y-3">
              {budgets.map((b) => {
                const spent = spentThisMonth(b.category);
                const pct = Math.min(100, Math.round((spent / b.monthly_limit_paise) * 100));
                const over = spent > b.monthly_limit_paise;
                return (
                  <Card key={b.id}>
                    <div className="flex items-center justify-between">
                      <p className="font-medium capitalize text-ink">{b.category}</p>
                      <p className={`text-sm ${over ? "text-danger" : "text-ink-soft"}`}>
                        {formatPaise(spent)} / {formatPaise(b.monthly_limit_paise)}
                      </p>
                    </div>
                    <div className="mt-2 h-2 rounded-full bg-sage">
                      <div className={`h-2 rounded-full ${over ? "bg-danger" : "bg-emerald"}`} style={{ width: `${pct}%` }} />
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

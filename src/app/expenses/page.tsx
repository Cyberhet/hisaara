"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { Badge, Button, Card, EmptyState, PageHeader } from "@/components/ui";

interface Expense {
  id: string;
  category: string;
  amount_paise: number;
  description: string | null;
  occurred_at: string;
}

const CATEGORIES = ["work", "groceries", "food", "transport", "other"] as const;

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[] | null>(null);
  const [category, setCategory] = useState<string>("work");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  function load() {
    api<{ expenses: Expense[] }>("/api/expenses").then((r) => setExpenses(r.expenses));
  }
  useEffect(load, []);

  const byCategory = CATEGORIES.map((c) => ({
    category: c,
    total: (expenses ?? []).filter((e) => e.category === c).reduce((sum, e) => sum + e.amount_paise, 0),
  })).filter((c) => c.total > 0);

  async function addExpense(e: React.FormEvent) {
    e.preventDefault();
    if (!amount) return;
    setSaving(true);
    try {
      await api("/api/expenses", {
        method: "POST",
        body: JSON.stringify({ category, amountPaise: rupeesToPaise(Number(amount)), description: description || undefined }),
      });
      setAmount("");
      setDescription("");
      load();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <PageHeader title="Expenses" subtitle="Household and work spending" />
      <div className="space-y-5 px-5">
        <Card>
          <form onSubmit={addExpense} className="space-y-3">
            <div className="flex gap-2 overflow-x-auto">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c}
                  onClick={() => setCategory(c)}
                  className={`flex-none rounded-full px-3 py-1.5 text-xs font-medium capitalize ${category === c ? "bg-emerald text-ivory" : "bg-sage text-emerald-dark"}`}
                >
                  {c}
                </button>
              ))}
            </div>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Amount (₹)"
              className="w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-sm"
            />
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Note (optional)"
              className="w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-sm"
            />
            <Button disabled={!amount || saving}>Add expense</Button>
          </form>
        </Card>

        {byCategory.length > 0 && (
          <Card>
            <p className="mb-2 text-sm font-medium text-ink">By category</p>
            <div className="space-y-1.5">
              {byCategory.map((c) => (
                <div key={c.category} className="flex justify-between text-sm">
                  <span className="capitalize text-ink-soft">{c.category}</span>
                  <span className="font-medium text-ink">{formatPaise(c.total)}</span>
                </div>
              ))}
            </div>
          </Card>
        )}

        <div>
          <h2 className="mb-2 font-display text-lg font-semibold text-ink">History</h2>
          {!expenses || expenses.length === 0 ? (
            <EmptyState title="No expenses yet" />
          ) : (
            <div className="space-y-2">
              {expenses.map((e) => (
                <Card key={e.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-ink">{formatPaise(e.amount_paise)}</p>
                    {e.description && <p className="text-xs text-ink-soft">{e.description}</p>}
                  </div>
                  <Badge>{e.category}</Badge>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

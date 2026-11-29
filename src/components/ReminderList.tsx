"use client";

import { useState } from "react";
import { api } from "@/lib/client";
import { Button, Card } from "@/components/ui";

export interface ReminderView {
  id: string;
  message: string;
  dueLabel: string;
  done: boolean;
}

export function ReminderList({ reminders }: { reminders: ReminderView[] }) {
  const [doneIds, setDoneIds] = useState<string[]>(reminders.filter((r) => r.done).map((r) => r.id));
  const [busy, setBusy] = useState<string | null>(null);

  return (
    <Card className="divide-y divide-ink/8 p-0">
      {reminders.map((r) => {
        const done = doneIds.includes(r.id);
        return (
          <div key={r.id} className="flex items-center gap-3 px-4 py-3">
            <div className="flex-1">
              <p className={`text-sm ${done ? "text-ink-soft line-through" : "text-ink"}`}>{r.message}</p>
              <p className="text-xs text-ink-soft">Due {r.dueLabel}</p>
            </div>
            {!done && (
              <Button
                disabled={busy === r.id}
                onClick={async () => {
                  setBusy(r.id);
                  await api(`/api/reminders/${r.id}/done`, { method: "POST" });
                  setDoneIds((prev) => [...prev, r.id]);
                  setBusy(null);
                }}
              >
                Done
              </Button>
            )}
          </div>
        );
      })}
    </Card>
  );
}

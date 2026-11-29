"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { Button, Card } from "@/components/ui";

export interface DeadlineOption {
  id: string;
  label: string;
}

export function DeadlineForm({ agreements }: { agreements: DeadlineOption[] }) {
  const [agreementId, setAgreementId] = useState(agreements[0]?.id ?? "");
  const [date, setDate] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  if (agreements.length === 0) return null;

  return (
    <Card>
      <p className="text-sm font-medium text-ink">Delivery deadline</p>
      <p className="mt-1 text-xs text-ink-soft">Sets a date and adds a linked reminder.</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <select
          aria-label="Agreement for deadline"
          value={agreementId}
          onChange={(e) => setAgreementId(e.target.value)}
          className="rounded-xl border border-ink/15 bg-ivory px-3 py-2 text-sm text-ink"
        >
          {agreements.map((a) => (
            <option key={a.id} value={a.id}>{a.label}</option>
          ))}
        </select>
        <input
          aria-label="Deadline date"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className="rounded-xl border border-ink/15 bg-ivory px-3 py-2 text-sm text-ink"
        />
        <Button
          disabled={!agreementId || !date || busy}
          onClick={async () => {
            setBusy(true);
            await api(`/api/agreements/${agreementId}/deadline`, {
              method: "POST",
              body: JSON.stringify({ dueAt: new Date(`${date}T23:59:59Z`).toISOString() }),
            });
            setBusy(false);
            setDate("");
            router.refresh();
          }}
        >
          Set deadline
        </Button>
      </div>
    </Card>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { formatPaise } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader, Spinner } from "@/components/ui";

interface Row {
  id: string;
  item: string;
  quantity: number;
  contractor?: { name: string };
  ledger: { outstandingPaise: number; totalPaidPaise: number };
}

export default function MoneyPage() {
  const [worker, setWorker] = useState<{ upi_vpa: string | null } | null>(null);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [vpa, setVpa] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ worker: { upi_vpa: string | null } | null }>("/api/session").then((r) => setWorker(r.worker));
    api<{ agreements: Row[] }>("/api/agreements").then((r) => setRows(r.agreements));
  }, []);

  async function saveVpa() {
    setSaving(true);
    try {
      await api("/api/payment-config", { method: "POST", body: JSON.stringify({ upiVpa: vpa }) });
      setWorker({ upi_vpa: vpa });
    } finally {
      setSaving(false);
    }
  }

  const outstandingRows = (rows ?? []).filter((r) => r.ledger.outstandingPaise > 0);
  const settledRows = (rows ?? []).filter((r) => r.ledger.outstandingPaise <= 0 && r.ledger.totalPaidPaise > 0);

  return (
    <div>
      <PageHeader title="Money" subtitle="Payment requests, receipts and your UPI details" />
      <div className="space-y-5 px-5">
        {worker && !worker.upi_vpa && (
          <Card className="border-gold/40 bg-gold-soft/30">
            <p className="mb-2 text-sm font-medium text-ink">Add your UPI ID to generate scannable QR codes</p>
            <div className="flex gap-2">
              <input
                value={vpa}
                onChange={(e) => setVpa(e.target.value)}
                placeholder="yourname@upi"
                className="flex-1 rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm"
              />
              <button onClick={saveVpa} disabled={!vpa || saving} className="rounded-xl bg-emerald px-4 py-2 text-sm font-semibold text-ivory disabled:opacity-50">
                Save
              </button>
            </div>
          </Card>
        )}

        {!rows ? (
          <div className="flex justify-center py-10 text-ink-soft">
            <Spinner />
          </div>
        ) : rows.length === 0 ? (
          <EmptyState title="No agreements yet" />
        ) : (
          <>
            {outstandingRows.length > 0 && (
              <div>
                <h2 className="mb-2 font-display text-lg font-semibold text-ink">Payments pending</h2>
                <div className="space-y-3">
                  {outstandingRows.map((r) => (
                    <Link key={r.id} href={`/money/${r.id}`}>
                      <Card className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-ink">{r.contractor?.name ?? "Contractor"}</p>
                          <p className="text-sm text-ink-soft">{r.quantity} {r.item}</p>
                        </div>
                        <Badge tone="gold">{formatPaise(r.ledger.outstandingPaise)}</Badge>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}
            {settledRows.length > 0 && (
              <div>
                <h2 className="mb-2 font-display text-lg font-semibold text-ink">Settled</h2>
                <div className="space-y-3">
                  {settledRows.map((r) => (
                    <Link key={r.id} href={`/money/${r.id}`}>
                      <Card className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-ink">{r.contractor?.name ?? "Contractor"}</p>
                          <p className="text-sm text-ink-soft">{r.quantity} {r.item}</p>
                        </div>
                        <Badge tone="sage">Paid {formatPaise(r.ledger.totalPaidPaise)}</Badge>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

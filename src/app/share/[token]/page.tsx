"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/client";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { Badge, Button, Card, Spinner } from "@/components/ui";
import { Timeline, type TimelineEvent } from "@/components/Timeline";

interface Detail {
  agreement: { id: string; item: string; quantity: number; unit_rate_paise: number; status: string };
  workerName: string;
  ledger: { agreedValuePaise: number; earnedPaise: number; totalPaidPaise: number; outstandingPaise: number; deliveredQuantity: number; remainingQuantity: number };
  timeline: TimelineEvent[];
  payments: { id: string; amount_paise: number; status: string }[];
}

type Panel = null | "correction" | "payment" | "rateClaim" | "paymentClaim";

export default function SharePortalPage() {
  const { token } = useParams<{ token: string }>();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<Detail>(`/api/share/${token}`);
      setDetail(data);
    } catch {
      setNotice("This link is invalid or has expired.");
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function withBusy(fn: () => Promise<string>) {
    setBusy(true);
    try {
      const msg = await fn();
      setNotice(msg);
      await load();
      setPanel(null);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  if (!detail) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-6">
        {notice ? <p className="text-center text-sm text-danger">{notice}</p> : <Spinner />}
      </div>
    );
  }

  const { agreement, workerName, ledger, timeline, payments } = detail;
  const unacknowledged = payments.filter((p) => p.status === "worker_recorded");

  return (
    <div className="min-h-screen px-5 pb-16 pt-10">
      <div className="mb-1 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-emerald" />
        <p className="text-xs font-medium text-ink-soft">Hisaara · shared agreement</p>
      </div>
      <h1 className="font-display text-2xl font-semibold text-ink">{workerName}&apos;s agreement with you</h1>
      <p className="mt-1 text-sm text-ink-soft">
        {agreement.quantity} {agreement.item} @ {formatPaise(agreement.unit_rate_paise)}/unit
      </p>

      <div className="mt-5">
        <Badge tone={agreement.status === "acknowledged" ? "sage" : "warning"}>{agreement.status.replace("_", " ")}</Badge>
      </div>

      {notice && <p className="mt-4 rounded-xl bg-sage/60 px-3 py-2 text-sm text-emerald-dark">{notice}</p>}

      <Card className="mt-5">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <Stat label="Agreed value" value={formatPaise(ledger.agreedValuePaise)} />
          <Stat label="Earned so far" value={formatPaise(ledger.earnedPaise)} />
          <Stat label="Paid" value={formatPaise(ledger.totalPaidPaise)} />
          <Stat label="Outstanding" value={formatPaise(ledger.outstandingPaise)} />
        </div>
      </Card>

      {agreement.status !== "acknowledged" && (
        <Button className="mt-4 w-full" disabled={busy} onClick={() => withBusy(async () => { await api(`/api/share/${token}/acknowledge`, { method: "POST" }); return "You acknowledged this agreement."; })}>
          Acknowledge agreement
        </Button>
      )}

      {unacknowledged.length > 0 && (
        <Card className="mt-4">
          <p className="mb-2 text-sm font-medium text-ink">Payments awaiting your confirmation</p>
          {unacknowledged.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-1.5">
              <span className="text-sm text-ink">{formatPaise(p.amount_paise)}</span>
              <Button
                variant="secondary"
                className="px-3 py-1.5 text-xs"
                disabled={busy}
                onClick={() => withBusy(async () => { await api(`/api/share/${token}/payments/${p.id}/acknowledge`, { method: "POST" }); return "Payment confirmed."; })}
              >
                Confirm received
              </Button>
            </div>
          ))}
        </Card>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => setPanel(panel === "correction" ? null : "correction")}>Suggest a correction</Button>
        <Button variant="secondary" onClick={() => setPanel(panel === "payment" ? null : "payment")}>I made a payment</Button>
        <Button variant="ghost" onClick={() => setPanel(panel === "rateClaim" ? null : "rateClaim")}>The rate was different</Button>
        <Button variant="ghost" onClick={() => setPanel(panel === "paymentClaim" ? null : "paymentClaim")}>I paid a different amount</Button>
      </div>

      {panel === "correction" && <CorrectionPanel busy={busy} onSubmit={(field, newValue, reason) => withBusy(async () => {
        await api(`/api/share/${token}/corrections`, { method: "POST", body: JSON.stringify({ field, newValue, reason: reason || undefined }) });
        return "Correction suggested — the worker will review it.";
      })} />}
      {panel === "payment" && <AmountPanel label="Amount you paid (₹)" busy={busy} onSubmit={(amount) => withBusy(async () => {
        await api(`/api/share/${token}/payments`, { method: "POST", body: JSON.stringify({ amountPaise: rupeesToPaise(amount) }) });
        return "Payment recorded — ask the worker to acknowledge it.";
      })} />}
      {panel === "rateClaim" && <AmountPanel label="Rate you agreed to (₹ per unit)" busy={busy} onSubmit={(amount) => withBusy(async () => {
        await api(`/api/share/${token}/rate-claims`, { method: "POST", body: JSON.stringify({ claimedRatePaise: rupeesToPaise(amount) }) });
        return "Logged — compare it against the original agreement below.";
      })} />}
      {panel === "paymentClaim" && <AmountPanel label="Total you believe you've paid (₹)" busy={busy} onSubmit={(amount) => withBusy(async () => {
        await api(`/api/share/${token}/payment-claims`, { method: "POST", body: JSON.stringify({ claimedAmountPaise: rupeesToPaise(amount) }) });
        return "Logged — compare it against recorded payments below.";
      })} />}

      <div className="mt-8">
        <h2 className="mb-3 font-display text-lg font-semibold text-ink">History</h2>
        <Card>
          <Timeline events={timeline} />
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-ink-soft">{label}</p>
      <p className="font-display text-base font-semibold text-ink">{value}</p>
    </div>
  );
}

function CorrectionPanel({ busy, onSubmit }: { busy: boolean; onSubmit: (field: string, newValue: string, reason: string) => void }) {
  const [field, setField] = useState("unit_rate_paise");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  return (
    <Card className="mt-3 animate-rise-in space-y-3">
      <select value={field} onChange={(e) => setField(e.target.value)} className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm">
        <option value="unit_rate_paise">Rate per unit</option>
        <option value="quantity">Total quantity</option>
        <option value="item">Item name</option>
      </select>
      <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="Correct value" className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm" />
      <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm" />
      <Button disabled={!value || busy} onClick={() => onSubmit(field, field === "unit_rate_paise" ? String(rupeesToPaise(Number(value))) : value, reason)}>
        Submit
      </Button>
    </Card>
  );
}

function AmountPanel({ label, busy, onSubmit }: { label: string; busy: boolean; onSubmit: (amount: number) => void }) {
  const [value, setValue] = useState("");
  return (
    <Card className="mt-3 animate-rise-in space-y-3">
      <label className="block">
        <span className="mb-1 block text-sm text-ink">{label}</span>
        <input type="number" value={value} onChange={(e) => setValue(e.target.value)} className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm" />
      </label>
      <Button disabled={!value || busy} onClick={() => onSubmit(Number(value))}>
        Submit
      </Button>
    </Card>
  );
}

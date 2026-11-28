"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { api, newIdempotencyKey } from "@/lib/client";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { Badge, Button, Card, PageHeader, Spinner } from "@/components/ui";
import { Timeline, type TimelineEvent } from "@/components/Timeline";

interface Agreement {
  id: string;
  item: string;
  quantity: number;
  unit_rate_paise: number;
  total_value_paise: number;
  delivered_quantity: number;
  status: string;
  share_token: string;
}
interface Contractor {
  id: string;
  name: string;
  phone: string | null;
}
interface Ledger {
  agreedValuePaise: number;
  earnedPaise: number;
  totalPaidPaise: number;
  outstandingPaise: number;
  deliveredQuantity: number;
  remainingQuantity: number;
}
interface Detail {
  agreement: Agreement;
  contractor: Contractor;
  ledger: Ledger;
  timeline: TimelineEvent[];
}

type Panel = null | "delivery" | "payment" | "correction";

export default function AgreementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    const data = await api<Detail>(`/api/agreements/${id}`);
    setDetail(data);
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!detail) {
    return (
      <div className="flex justify-center py-20 text-ink-soft">
        <Spinner />
      </div>
    );
  }

  const { agreement, contractor, ledger, timeline } = detail;
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}/share/${agreement.share_token}` : "";

  async function withBusy(fn: () => Promise<void>) {
    setBusy(true);
    try {
      await fn();
      await load();
      setPanel(null);
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title={contractor.name}
        subtitle={`${agreement.quantity} ${agreement.item} · ${formatPaise(agreement.unit_rate_paise)}/unit`}
        action={<Badge tone={agreement.status === "acknowledged" ? "sage" : "warning"}>{agreement.status.replace("_", " ")}</Badge>}
      />

      <div className="space-y-5 px-5">
        <Card>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <Stat label="Agreed value" value={formatPaise(ledger.agreedValuePaise)} />
            <Stat label="Earned so far" value={formatPaise(ledger.earnedPaise)} />
            <Stat label="Paid" value={formatPaise(ledger.totalPaidPaise)} />
            <Stat label="Outstanding" value={formatPaise(ledger.outstandingPaise)} tone={ledger.outstandingPaise > 0 ? "text-gold" : "text-emerald"} />
            <Stat label="Delivered" value={`${ledger.deliveredQuantity}/${agreement.quantity}`} />
            <Stat label="Remaining" value={String(ledger.remainingQuantity)} />
          </div>
        </Card>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setPanel(panel === "delivery" ? null : "delivery")}>
            Record delivery
          </Button>
          <Button variant="secondary" onClick={() => setPanel(panel === "payment" ? null : "payment")}>
            Record payment
          </Button>
          <Button variant="ghost" onClick={() => setPanel(panel === "correction" ? null : "correction")}>
            Suggest correction
          </Button>
        </div>

        {notice && (
          <p role="alert" className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
            {notice}
          </p>
        )}

        {panel === "delivery" && (
          <DeliveryForm busy={busy} onSubmit={(quantity, note) => withBusy(() => recordDelivery(id, quantity, note))} />
        )}
        {panel === "payment" && (
          <PaymentForm busy={busy} onSubmit={(amountPaise, method) => withBusy(() => recordPayment(id, amountPaise, method))} />
        )}
        {panel === "correction" && (
          <CorrectionForm agreement={agreement} busy={busy} onSubmit={(field, newValue, reason) => withBusy(() => suggestCorrection(id, field, newValue, reason))} />
        )}

        <Card>
          <p className="mb-2 text-sm font-medium text-ink">Share with {contractor.name}</p>
          <p className="mb-3 text-xs text-ink-soft">No app install needed — they can view, acknowledge or suggest a correction.</p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => navigator.clipboard?.writeText(shareUrl).then(() => setNotice("Link copied"))}
            >
              Copy link
            </Button>
            <a
              href={buildWhatsAppLink(
                `Hisaara: ${agreement.quantity} ${agreement.item} @ ${formatPaise(agreement.unit_rate_paise)} each. Please review and acknowledge: ${shareUrl}`,
                contractor.phone
              )}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Share on WhatsApp
            </a>
          </div>
        </Card>

        <div>
          <h2 className="mb-3 font-display text-lg font-semibold text-ink">Work Fingerprint</h2>
          <Card>
            <Timeline events={timeline} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div>
      <p className="text-xs text-ink-soft">{label}</p>
      <p className={`font-display text-base font-semibold ${tone ?? "text-ink"}`}>{value}</p>
    </div>
  );
}

function DeliveryForm({ busy, onSubmit }: { busy: boolean; onSubmit: (quantity: number, note: string) => void }) {
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");
  return (
    <Card className="animate-rise-in space-y-3">
      <Field label="Quantity delivered">
        <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(e.target.value)} className={inputClass} />
      </Field>
      <Field label="Note (optional)">
        <input value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} />
      </Field>
      <Button disabled={!quantity || busy} onClick={() => onSubmit(Number(quantity), note)}>
        {busy ? <Spinner className="h-4 w-4" /> : "Save delivery"}
      </Button>
    </Card>
  );
}

function PaymentForm({ busy, onSubmit }: { busy: boolean; onSubmit: (amountPaise: number, method: string) => void }) {
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("cash");
  return (
    <Card className="animate-rise-in space-y-3">
      <Field label="Amount received (₹)">
        <input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} />
      </Field>
      <Field label="Method">
        <select value={method} onChange={(e) => setMethod(e.target.value)} className={inputClass}>
          <option value="cash">Cash</option>
          <option value="upi">UPI</option>
          <option value="bank">Bank transfer</option>
        </select>
      </Field>
      <Button disabled={!amount || busy} onClick={() => onSubmit(rupeesToPaise(Number(amount)), method)}>
        {busy ? <Spinner className="h-4 w-4" /> : "Save payment"}
      </Button>
    </Card>
  );
}

function CorrectionForm({ agreement, busy, onSubmit }: { agreement: Agreement; busy: boolean; onSubmit: (field: string, newValue: string, reason: string) => void }) {
  const [field, setField] = useState("unit_rate_paise");
  const [newValue, setNewValue] = useState("");
  const [reason, setReason] = useState("");
  return (
    <Card className="animate-rise-in space-y-3">
      <Field label="What's wrong?">
        <select value={field} onChange={(e) => setField(e.target.value)} className={inputClass}>
          <option value="unit_rate_paise">Rate per unit</option>
          <option value="quantity">Total quantity</option>
          <option value="item">Item name</option>
        </select>
      </Field>
      <Field label={field === "unit_rate_paise" ? "Correct rate (₹)" : "Correct value"}>
        <input value={newValue} onChange={(e) => setNewValue(e.target.value)} className={inputClass} />
      </Field>
      <Field label="Reason (optional)">
        <input value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} />
      </Field>
      <p className="text-xs text-ink-soft">The original record is kept — this only becomes final once applied.</p>
      <Button
        disabled={!newValue || busy}
        onClick={() => onSubmit(field, field === "unit_rate_paise" ? String(rupeesToPaise(Number(newValue))) : newValue, reason)}
      >
        {busy ? <Spinner className="h-4 w-4" /> : "Suggest correction"}
      </Button>
      <input type="hidden" value={agreement.id} readOnly />
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {children}
    </label>
  );
}

const inputClass = "w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-sm text-ink focus:border-emerald focus:outline-none focus:ring-2 focus:ring-emerald/20";

async function recordDelivery(id: string, quantity: number, note: string) {
  await api(`/api/agreements/${id}/deliveries`, {
    method: "POST",
    body: JSON.stringify({ quantity, note: note || undefined, idempotencyKey: newIdempotencyKey() }),
  });
}

async function recordPayment(id: string, amountPaise: number, method: string) {
  await api(`/api/agreements/${id}/payments`, {
    method: "POST",
    body: JSON.stringify({ amountPaise, method, idempotencyKey: newIdempotencyKey() }),
  });
}

async function suggestCorrection(id: string, field: string, newValue: string, reason: string) {
  await api(`/api/agreements/${id}/corrections`, {
    method: "POST",
    body: JSON.stringify({ field, newValue, reason: reason || undefined }),
  });
}

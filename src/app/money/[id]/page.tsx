"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/client";
import { formatPaise } from "@/lib/money";
import { buildUpiLink } from "@/lib/upi";
import { buildWhatsAppLink } from "@/lib/whatsapp";
import { Badge, Button, Card, PageHeader, Spinner } from "@/components/ui";
import { QrCode } from "@/components/QrCode";

interface Detail {
  agreement: { id: string; item: string; quantity: number; share_token: string };
  contractor: { name: string; phone: string | null };
  ledger: { outstandingPaise: number; totalPaidPaise: number };
  payments: { id: string; amount_paise: number; status: string; method: string; receipt_token: string | null; created_at: string }[];
}

export default function MoneyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [vpa, setVpa] = useState<string | null>(null);
  const [requestAmount, setRequestAmount] = useState("");

  const load = useCallback(async () => {
    const data = await api<Detail>(`/api/agreements/${id}`);
    setDetail(data);
    setRequestAmount(String(data.ledger.outstandingPaise / 100));
  }, [id]);

  useEffect(() => {
    load();
    api<{ worker: { upi_vpa: string | null } | null }>("/api/session").then((r) => setVpa(r.worker?.upi_vpa ?? null));
  }, [load]);

  if (!detail) {
    return (
      <div className="flex justify-center py-20 text-ink-soft">
        <Spinner />
      </div>
    );
  }

  const { agreement, contractor, ledger, payments } = detail;
  const amountPaise = Math.round(Number(requestAmount || 0) * 100);
  const requestUrl = typeof window !== "undefined" ? `${window.location.origin}/share/${agreement.share_token}` : "";
  const message = `Hisaara payment request: ${formatPaise(amountPaise)} pending for ${agreement.quantity} ${agreement.item}. View details: ${requestUrl}`;

  return (
    <div>
      <PageHeader title={contractor.name} subtitle={`${agreement.quantity} ${agreement.item}`} action={<Badge tone="gold">{formatPaise(ledger.outstandingPaise)}</Badge>} />

      <div className="space-y-5 px-5">
        <Card>
          <p className="mb-3 text-sm font-medium text-ink">Request a payment</p>
          <label className="mb-3 block">
            <span className="mb-1 block text-xs text-ink-soft">Amount (₹)</span>
            <input
              type="number"
              value={requestAmount}
              onChange={(e) => setRequestAmount(e.target.value)}
              className="w-full rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-sm"
            />
          </label>

          {vpa ? (
            <div className="flex flex-col items-center gap-3 rounded-xl bg-ivory-deep p-4">
              <QrCode
                value={buildUpiLink({ vpa, payeeName: "Hisaara Worker", amountPaise, note: `${agreement.item} payment`, referenceId: agreement.id.slice(0, 12) })}
              />
              <p className="text-xs text-ink-soft">Scan with any UPI app to pay {formatPaise(amountPaise)}</p>
            </div>
          ) : (
            <p className="rounded-xl bg-warning-soft px-3 py-2 text-xs text-warning">Add a UPI ID on the Money page to generate a QR code.</p>
          )}

          <a
            href={buildWhatsAppLink(message, contractor.phone)}
            target="_blank"
            rel="noreferrer"
            className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white"
          >
            Send request on WhatsApp
          </a>
        </Card>

        <div>
          <h2 className="mb-2 font-display text-lg font-semibold text-ink">Payments &amp; receipts</h2>
          {payments.length === 0 ? (
            <p className="text-sm text-ink-soft">No payments recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {payments.map((p) => (
                <Card key={p.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-ink">{formatPaise(p.amount_paise)}</p>
                    <p className="text-xs text-ink-soft">{p.method} · {new Date(p.created_at).toLocaleDateString("en-IN")}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={p.status === "mutually_acknowledged" ? "sage" : p.status === "provider_verified" ? "sage" : "warning"}>
                      {p.status.replace("_", " ")}
                    </Badge>
                    {p.receipt_token && (
                      <a href={`/receipts/${p.receipt_token}`} target="_blank" rel="noreferrer" className="text-xs font-medium text-emerald underline">
                        Receipt
                      </a>
                    )}
                    {p.status === "worker_recorded" && <AcknowledgeButton paymentId={p.id} onDone={load} />}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AcknowledgeButton({ paymentId, onDone }: { paymentId: string; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="ghost"
      className="px-2 py-1 text-xs"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await api(`/api/payments/${paymentId}/acknowledge`, { method: "POST" });
        setBusy(false);
        onDone();
      }}
    >
      Acknowledge
    </Button>
  );
}

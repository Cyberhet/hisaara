"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/client";
import { formatPaise } from "@/lib/money";
import { Badge, Card, Spinner } from "@/components/ui";
import { QrCode } from "@/components/QrCode";

interface ReceiptData {
  payment: { amount_paise: number; method: string; status: string; created_at: string; acknowledged_at: string | null };
  item: string;
  workerName: string;
  contractorName: string;
}

const STATUS_LABEL: Record<string, { label: string; tone: "sage" | "warning" | "gold" }> = {
  worker_recorded: { label: "Recorded by worker only", tone: "warning" },
  mutually_acknowledged: { label: "Mutually acknowledged", tone: "sage" },
  provider_verified: { label: "Provider verified", tone: "sage" },
};

export default function ReceiptPage() {
  const { token } = useParams<{ token: string }>();
  const [data, setData] = useState<ReceiptData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    api<ReceiptData>(`/api/receipts/${token}`)
      .then(setData)
      .catch(() => setError(true));
  }, [token]);

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center px-6">
        <p className="text-sm text-danger">Receipt not found.</p>
      </div>
    );
  }
  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const status = STATUS_LABEL[data.payment.status] ?? { label: data.payment.status, tone: "warning" as const };
  const verifyUrl = typeof window !== "undefined" ? window.location.href : "";

  return (
    <div className="flex min-h-screen flex-col items-center px-6 py-14">
      <Card className="w-full max-w-sm text-center">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-soft">Hisaara digital receipt</p>
        <p className="mt-3 font-display text-3xl font-semibold text-ink">{formatPaise(data.payment.amount_paise)}</p>
        <p className="mt-1 text-sm text-ink-soft">for {data.item}</p>

        <div className="mt-4">
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>

        <div className="mt-5 flex justify-center">
          <QrCode value={verifyUrl} size={160} />
        </div>
        <p className="mt-2 text-xs text-ink-soft">Scan to re-verify this receipt</p>

        <dl className="mt-5 space-y-1.5 text-left text-sm">
          <Row k="From" v={data.contractorName} />
          <Row k="To" v={data.workerName} />
          <Row k="Method" v={data.payment.method} />
          <Row k="Recorded" v={new Date(data.payment.created_at).toLocaleString("en-IN")} />
          {data.payment.acknowledged_at && <Row k="Acknowledged" v={new Date(data.payment.acknowledged_at).toLocaleString("en-IN")} />}
        </dl>

        <p className="mt-5 text-xs text-ink-soft">
          This confirms the payment was recorded in Hisaara{data.payment.status !== "worker_recorded" ? " and independently acknowledged" : ""}. It is not proof of
          funds transfer by a bank or payment provider.
        </p>
      </Card>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-ink/8 py-1.5 last:border-0">
      <dt className="text-ink-soft">{k}</dt>
      <dd className="font-medium text-ink">{v}</dd>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { formatPaise } from "@/lib/money";
import { Badge, Button, Card, EmptyState, PageHeader } from "@/components/ui";

interface RateClaim {
  id: string;
  agreement_id: string;
  item: string;
  claimed_by: string;
  claimed_rate_paise: number;
  discrepancy_paise: number;
}
interface PaymentClaim {
  id: string;
  agreement_id: string;
  item: string;
  claimed_by: string;
  claimed_amount_paise: number;
  discrepancy_paise: number;
}

export default function DisputesPage() {
  const [data, setData] = useState<{ rateClaims: RateClaim[]; paymentClaims: PaymentClaim[] } | null>(null);

  function load() {
    api<{ rateClaims: RateClaim[]; paymentClaims: PaymentClaim[] }>("/api/disputes").then(setData);
  }
  useEffect(load, []);

  async function resolveRate(id: string) {
    await api(`/api/disputes/rate-claims/${id}/resolve`, { method: "POST" });
    load();
  }
  async function resolvePayment(id: string) {
    await api(`/api/disputes/payment-claims/${id}/resolve`, { method: "POST" });
    load();
  }

  const total = (data?.rateClaims.length ?? 0) + (data?.paymentClaims.length ?? 0);

  return (
    <div>
      <PageHeader title="Hisaab Milao" subtitle="Promise Drift Detector — reconcile conflicting claims" />
      <div className="space-y-4 px-5">
        {data && total === 0 && <EmptyState title="No open disputes" body="Conflicting rates or payments will show up here for reconciliation." />}

        {data?.rateClaims.map((c) => (
          <Card key={c.id} className="border-danger/30">
            <Badge tone="danger">Rate mismatch</Badge>
            <p className="mt-2 text-sm text-ink">
              {c.claimed_by === "worker" ? "You" : "Contractor"} stated <strong>{formatPaise(c.claimed_rate_paise)}</strong>/unit for {c.item} — a potential
              discrepancy of <strong>{formatPaise(Math.abs(c.discrepancy_paise))}</strong> across the full order.
            </p>
            <div className="mt-3 flex gap-2">
              <Link href={`/work/${c.agreement_id}`} className="text-sm font-medium text-emerald underline">
                View agreement
              </Link>
              <Button variant="secondary" className="ml-auto px-3 py-1.5 text-xs" onClick={() => resolveRate(c.id)}>
                Mark reconciled
              </Button>
            </div>
          </Card>
        ))}

        {data?.paymentClaims.map((c) => (
          <Card key={c.id} className="border-danger/30">
            <Badge tone="danger">Payment mismatch</Badge>
            <p className="mt-2 text-sm text-ink">
              {c.claimed_by === "worker" ? "You" : "Contractor"} claimed <strong>{formatPaise(c.claimed_amount_paise)}</strong> paid for {c.item} — a discrepancy of{" "}
              <strong>{formatPaise(Math.abs(c.discrepancy_paise))}</strong> vs. recorded payments.
            </p>
            <div className="mt-3 flex gap-2">
              <Link href={`/work/${c.agreement_id}`} className="text-sm font-medium text-emerald underline">
                View agreement
              </Link>
              <Button variant="secondary" className="ml-auto px-3 py-1.5 text-xs" onClick={() => resolvePayment(c.id)}>
                Mark reconciled
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

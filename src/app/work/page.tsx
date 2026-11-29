import Link from "next/link";
import { redirect } from "next/navigation";
import { requireWorker } from "@/lib/session";
import { getLedger, listAgreementsForWorker } from "@/lib/repo/agreements";
import { getContractor } from "@/lib/repo/contractors";
import { formatPaise } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { DeadlineForm } from "@/components/DeadlineForm";

export default async function WorkPage() {
  const worker = await requireWorker();
  if (!worker) redirect("/onboarding");

  const agreements = listAgreementsForWorker(worker.id).map((a) => ({
    agreement: a,
    contractor: getContractor(a.contractor_id),
    ledger: getLedger(a.id),
  }));

  const byContractor = new Map<string, { name: string; count: number; valuePaise: number; outstandingPaise: number }>();
  for (const { agreement, contractor, ledger } of agreements) {
    const row = byContractor.get(agreement.contractor_id) ?? { name: contractor?.name ?? "Contractor", count: 0, valuePaise: 0, outstandingPaise: 0 };
    row.count += 1;
    row.valuePaise += agreement.total_value_paise;
    row.outstandingPaise += Math.max(0, ledger.outstandingPaise);
    byContractor.set(agreement.contractor_id, row);
  }

  return (
    <div>
      <PageHeader
        title="Work"
        subtitle={`${agreements.length} agreement${agreements.length === 1 ? "" : "s"}`}
        action={
          <Link href="/speak" className="rounded-full bg-emerald px-4 py-2 text-sm font-semibold text-ivory">
            + New
          </Link>
        }
      />
      <div className="space-y-3 px-5">
        {agreements.length > 0 && (
          <>
            <DeadlineForm agreements={agreements.map(({ agreement, contractor }) => ({ id: agreement.id, label: `${contractor?.name ?? "Contractor"} · ${agreement.quantity} ${agreement.item}` }))} />
            <div>
              <h2 className="mb-2 font-display text-lg font-semibold text-ink">By contractor</h2>
              <Card className="divide-y divide-ink/8 p-0">
                {Array.from(byContractor.values()).map((row) => (
                  <div key={row.name} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                    <span className="font-medium text-ink">
                      {row.name} <span className="text-ink-soft">({row.count})</span>
                    </span>
                    <span className="text-right text-ink-soft">
                      {formatPaise(row.valuePaise)} total · <span className="font-semibold text-gold">{formatPaise(row.outstandingPaise)} due</span>
                    </span>
                  </div>
                ))}
              </Card>
            </div>
          </>
        )}
        {agreements.length === 0 ? (
          <EmptyState title="No agreements yet" body="Speak a new work agreement — it only takes a sentence." />
        ) : (
          agreements.map(({ agreement, contractor, ledger }) => (
            <Link key={agreement.id} href={`/work/${agreement.id}`} className="block">
              <Card>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-display text-lg font-medium text-ink">{contractor?.name ?? "Contractor"}</p>
                    <p className="text-sm text-ink-soft">
                      {agreement.delivered_quantity}/{agreement.quantity} {agreement.item} delivered
                    </p>
                    {agreement.due_at && <p className="text-xs text-gold">Due {agreement.due_at.slice(0, 10)}</p>}
                  </div>
                  <Badge tone={agreement.status === "acknowledged" ? "sage" : "warning"}>{agreement.status.replace("_", " ")}</Badge>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-ink/8 pt-3 text-sm">
                  <span className="text-ink-soft">Outstanding</span>
                  <span className={`font-semibold ${ledger.outstandingPaise > 0 ? "text-gold" : "text-emerald"}`}>{formatPaise(ledger.outstandingPaise)}</span>
                </div>
              </Card>
            </Link>
          ))
        )}
      </div>
    </div>
  );
}

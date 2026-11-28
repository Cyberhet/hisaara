import Link from "next/link";
import { redirect } from "next/navigation";
import { requireWorker } from "@/lib/session";
import { getLedger, listAgreementsForWorker } from "@/lib/repo/agreements";
import { getContractor } from "@/lib/repo/contractors";
import { formatPaise } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";

export default async function WorkPage() {
  const worker = await requireWorker();
  if (!worker) redirect("/onboarding");

  const agreements = listAgreementsForWorker(worker.id).map((a) => ({
    agreement: a,
    contractor: getContractor(a.contractor_id),
    ledger: getLedger(a.id),
  }));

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

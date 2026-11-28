import Link from "next/link";
import { redirect } from "next/navigation";
import { requireWorker } from "@/lib/session";
import { aggregateOutstanding, listAgreementsForWorker } from "@/lib/repo/agreements";
import { listNotifications } from "@/lib/repo/notifications";
import { formatPaise } from "@/lib/money";
import { Badge, Card, EmptyState, PageHeader, StatTile } from "@/components/ui";

export default async function HomePage() {
  const worker = await requireWorker();
  if (!worker) redirect("/onboarding");

  const agreements = listAgreementsForWorker(worker.id);
  const { totalOutstandingPaise } = aggregateOutstanding(worker.id);
  const pendingAck = agreements.filter((a) => a.status === "pending_acknowledgment").length;
  const notifications = listNotifications(worker.id).slice(0, 5);

  return (
    <div>
      <PageHeader title={`Namaste, ${worker.name.split(" ")[0]}`} subtitle="Every promise, remembered." />

      <div className="space-y-4 px-5">
        <Link
          href="/speak"
          className="flex items-center gap-4 rounded-2xl bg-emerald px-5 py-5 text-ivory shadow-sm transition-transform hover:scale-[1.01] active:scale-[0.99]"
        >
          <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-ivory/15">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} className="h-6 w-6">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M6 11a6 6 0 0 0 12 0" strokeLinecap="round" />
              <path d="M12 17v3.5M9 20.5h6" strokeLinecap="round" />
            </svg>
          </span>
          <span>
            <span className="block font-display text-lg font-semibold">Tell Hisaara what happened</span>
            <span className="block text-sm text-ivory/80">New work, a delivery, a payment — just speak.</span>
          </span>
        </Link>

        <div className="flex gap-3">
          <StatTile label="Outstanding to you" value={formatPaise(totalOutstandingPaise)} tone={totalOutstandingPaise > 0 ? "gold" : "emerald"} />
          <StatTile label="Awaiting acknowledgment" value={String(pendingAck)} />
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">Recent activity</h2>
            <Link href="/notifications" className="text-sm font-medium text-emerald">
              See all
            </Link>
          </div>
          {notifications.length === 0 ? (
            <EmptyState title="Nothing yet" body="Speak your first agreement and it'll show up here." />
          ) : (
            <Card className="divide-y divide-ink/8 p-0">
              {notifications.map((n) => (
                <div key={n.id} className="flex items-start gap-3 px-4 py-3">
                  <Badge tone={n.type === "dispute" ? "danger" : "sage"}>{n.type.replace("_", " ")}</Badge>
                  <p className="flex-1 text-sm text-ink">{n.message}</p>
                </div>
              ))}
            </Card>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-ink">Your agreements</h2>
            <Link href="/work" className="text-sm font-medium text-emerald">
              See all
            </Link>
          </div>
          {agreements.length === 0 ? (
            <EmptyState title="No agreements yet" body="Use Speak to record your first work agreement." />
          ) : (
            <div className="space-y-3">
              {agreements.slice(0, 3).map((a) => (
                <Link key={a.id} href={`/work/${a.id}`} className="block">
                  <Card className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-ink">{a.quantity} {a.item}</p>
                      <p className="text-sm text-ink-soft">{formatPaise(a.total_value_paise)} total</p>
                    </div>
                    <Badge tone={a.status === "acknowledged" ? "sage" : "warning"}>{a.status.replace("_", " ")}</Badge>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { requireWorker } from "@/lib/session";
import { Card, PageHeader } from "@/components/ui";

const LINKS = [
  { href: "/expenses", label: "Expenses", desc: "Track household & work spending" },
  { href: "/savings", label: "Savings & budgets", desc: "Goals, contributions and limits" },
  { href: "/insights", label: "Insights", desc: "True Earnings & Fair Rate Calculator" },
  { href: "/disputes", label: "Hisaab Milao", desc: "Reconcile conflicting claims" },
  { href: "/notifications", label: "Notifications", desc: "Acknowledgments, reminders, disputes" },
];

export default async function MorePage() {
  const worker = await requireWorker();
  if (!worker) redirect("/onboarding");

  return (
    <div>
      <PageHeader title="More" subtitle={worker.name} />
      <div className="space-y-2 px-5">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href}>
            <Card className="flex items-center justify-between">
              <div>
                <p className="font-medium text-ink">{l.label}</p>
                <p className="text-sm text-ink-soft">{l.desc}</p>
              </div>
              <span aria-hidden className="text-ink-soft">→</span>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { requireWorker } from "@/lib/session";
import { Card, PageHeader } from "@/components/ui";
import { ReminderList } from "@/components/ReminderList";
import { listReminders } from "@/lib/repo/reminders";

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

  const reminders = listReminders(worker.id).slice(0, 5);

  return (
    <div>
      <PageHeader title="More" subtitle={worker.name} />
      {reminders.length > 0 && (
        <div className="px-5 pt-6">
          <h2 className="mb-2 font-display text-lg font-semibold text-ink">Reminders</h2>
          <ReminderList
            reminders={reminders.map((r) => ({
              id: r.id,
              message: r.message,
              dueLabel: new Date(r.due_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
              done: Boolean(r.done_at),
            }))}
          />
        </div>
      )}

      <div className="space-y-2 px-5 pt-6">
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

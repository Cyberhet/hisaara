"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";

interface Notification {
  id: string;
  type: string;
  message: string;
  agreement_id: string | null;
  read_at: string | null;
  created_at: string;
}

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[] | null>(null);

  useEffect(() => {
    api<{ notifications: Notification[] }>("/api/notifications").then((r) => setNotifications(r.notifications));
  }, []);

  async function markRead(id: string) {
    await api(`/api/notifications/${id}/read`, { method: "POST" });
    setNotifications((prev) => prev?.map((n) => (n.id === id ? { ...n, read_at: new Date().toISOString() } : n)) ?? null);
  }

  return (
    <div>
      <PageHeader title="Notifications" />
      <div className="space-y-2 px-5">
        {!notifications || notifications.length === 0 ? (
          <EmptyState title="No notifications yet" />
        ) : (
          notifications.map((n) => {
            const body = (
              <Card className={`flex items-start justify-between gap-3 ${n.read_at ? "opacity-60" : ""}`}>
                <div className="flex items-start gap-3">
                  <Badge tone={n.type === "dispute" ? "danger" : "sage"}>{n.type.replace("_", " ")}</Badge>
                  <div>
                    <p className="text-sm text-ink">{n.message}</p>
                    <p className="mt-1 text-xs text-ink-soft">{new Date(n.created_at).toLocaleString("en-IN")}</p>
                    {n.agreement_id && (
                      <Link href={`/work/${n.agreement_id}`} onClick={() => !n.read_at && markRead(n.id)} className="mt-1 inline-block text-xs font-medium text-emerald underline">
                        Open promise
                      </Link>
                    )}
                  </div>
                </div>
                {!n.read_at && (
                  <button onClick={() => markRead(n.id)} className="flex-none text-xs font-medium text-emerald">
                    Mark read
                  </button>
                )}
              </Card>
            );
            return <div key={n.id}>{body}</div>;
          })
        )}
      </div>
    </div>
  );
}

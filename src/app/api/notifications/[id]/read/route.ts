import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getNotification, markNotificationRead } from "@/lib/repo/notifications";
import { notFound, unauthorized } from "@/lib/api";

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workerId = await getWorkerId();
  const notification = getNotification(id);
  if (!notification) return notFound();
  if (notification.worker_id !== workerId) return unauthorized();

  markNotificationRead(id);
  return NextResponse.json({ ok: true });
}

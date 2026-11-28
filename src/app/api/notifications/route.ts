import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { listNotifications, unreadCount } from "@/lib/repo/notifications";

export async function GET() {
  const workerId = await getWorkerId();
  return NextResponse.json({ notifications: listNotifications(workerId), unread: unreadCount(workerId) });
}

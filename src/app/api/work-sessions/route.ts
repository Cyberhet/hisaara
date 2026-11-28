import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { createWorkSession, listWorkSessions } from "@/lib/repo/workSessions";
import { parseBody } from "@/lib/api";
import { workSessionSchema } from "@/lib/validation";

export async function GET() {
  const workerId = await getWorkerId();
  return NextResponse.json({ sessions: listWorkSessions(workerId) });
}

export async function POST(req: Request) {
  const parsed = await parseBody(req, workSessionSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const session = createWorkSession(workerId, parsed.data.hours, parsed.data.occurredAt);
  return NextResponse.json({ session }, { status: 201 });
}

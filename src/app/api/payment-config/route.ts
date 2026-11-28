import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { setWorkerUpi } from "@/lib/repo/workers";
import { parseBody } from "@/lib/api";
import { upiConfigSchema } from "@/lib/validation";

export async function POST(req: Request) {
  const parsed = await parseBody(req, upiConfigSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  setWorkerUpi(workerId, parsed.data.upiVpa);
  return NextResponse.json({ ok: true });
}

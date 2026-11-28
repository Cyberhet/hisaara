import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { getWorker, upsertWorker } from "@/lib/repo/workers";
import { parseBody } from "@/lib/api";
import { onboardingSchema } from "@/lib/validation";

export async function GET() {
  const id = await getWorkerId();
  const worker = getWorker(id);
  return NextResponse.json({ worker: worker ?? null });
}

export async function POST(req: Request) {
  const parsed = await parseBody(req, onboardingSchema);
  if ("error" in parsed) return parsed.error;
  const id = await getWorkerId();
  const worker = upsertWorker(id, parsed.data.name, parsed.data.phone ?? null, parsed.data.language);
  return NextResponse.json({ worker });
}

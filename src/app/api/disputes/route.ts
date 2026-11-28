import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { listOpenDisputes } from "@/lib/repo/agreements";

export async function GET() {
  const workerId = await getWorkerId();
  return NextResponse.json(listOpenDisputes(workerId));
}

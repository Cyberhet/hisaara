import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { createSavingsGoal, listSavingsGoals } from "@/lib/repo/savings";
import { parseBody } from "@/lib/api";
import { savingsGoalSchema } from "@/lib/validation";

export async function GET() {
  const workerId = await getWorkerId();
  return NextResponse.json({ goals: listSavingsGoals(workerId) });
}

export async function POST(req: Request) {
  const parsed = await parseBody(req, savingsGoalSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const goal = createSavingsGoal(workerId, parsed.data.name, parsed.data.targetPaise);
  return NextResponse.json({ goal }, { status: 201 });
}

import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { createBudget, listBudgets } from "@/lib/repo/savings";
import { parseBody } from "@/lib/api";
import { budgetSchema } from "@/lib/validation";

export async function GET() {
  const workerId = await getWorkerId();
  return NextResponse.json({ budgets: listBudgets(workerId) });
}

export async function POST(req: Request) {
  const parsed = await parseBody(req, budgetSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const budget = createBudget(workerId, parsed.data.category, parsed.data.monthlyLimitPaise);
  return NextResponse.json({ budget }, { status: 201 });
}

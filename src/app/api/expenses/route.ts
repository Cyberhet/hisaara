import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { createExpense, listExpenses } from "@/lib/repo/expenses";
import { parseBody } from "@/lib/api";
import { expenseSchema } from "@/lib/validation";

export async function GET() {
  const workerId = await getWorkerId();
  return NextResponse.json({ expenses: listExpenses(workerId) });
}

export async function POST(req: Request) {
  const parsed = await parseBody(req, expenseSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  const expense = createExpense(workerId, parsed.data.category, parsed.data.amountPaise, parsed.data.description ?? null, parsed.data.occurredAt);
  return NextResponse.json({ expense }, { status: 201 });
}

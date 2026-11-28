import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { aggregateOutstanding, listAgreementsForWorker, getLedger } from "@/lib/repo/agreements";
import { sumExpensesByCategory } from "@/lib/repo/expenses";
import { totalHours } from "@/lib/repo/workSessions";
import { trueEarnings } from "@/lib/insights";

export async function GET() {
  const workerId = await getWorkerId();
  const agreements = listAgreementsForWorker(workerId);
  const grossPaise = agreements.reduce((sum, a) => sum + getLedger(a.id).earnedPaise, 0);
  const workExpensesPaise = sumExpensesByCategory(workerId, "work");
  const hours = totalHours(workerId);
  const result = trueEarnings(grossPaise, workExpensesPaise, hours);
  return NextResponse.json({ ...result, totalHours: hours, outstanding: aggregateOutstanding(workerId).totalOutstandingPaise });
}

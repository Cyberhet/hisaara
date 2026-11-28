import { NextResponse } from "next/server";
import { getWorkerId } from "@/lib/session";
import { createAgreement, listAgreementsForWorker, getLedger } from "@/lib/repo/agreements";
import { getContractor } from "@/lib/repo/contractors";
import { parseBody, unauthorized } from "@/lib/api";
import { createAgreementSchema } from "@/lib/validation";
import { getIdempotentResponse, saveIdempotentResponse } from "@/lib/repo/idempotency";
import { getWorker } from "@/lib/repo/workers";

export async function GET() {
  const workerId = await getWorkerId();
  const agreements = listAgreementsForWorker(workerId).map((a) => ({
    ...a,
    contractor: getContractor(a.contractor_id),
    ledger: getLedger(a.id),
  }));
  return NextResponse.json({ agreements });
}

export async function POST(req: Request) {
  const parsed = await parseBody(req, createAgreementSchema);
  if ("error" in parsed) return parsed.error;
  const workerId = await getWorkerId();
  if (!getWorker(workerId)) return unauthorized("Complete onboarding first");

  const cached = getIdempotentResponse(parsed.data.idempotencyKey);
  if (cached) return NextResponse.json(cached);

  const agreement = createAgreement({
    workerId,
    contractorName: parsed.data.contractorName,
    contractorPhone: parsed.data.contractorPhone,
    item: parsed.data.item,
    quantity: parsed.data.quantity,
    unitRatePaise: parsed.data.unitRatePaise,
  });
  const response = { agreement };
  saveIdempotentResponse(parsed.data.idempotencyKey, response);
  return NextResponse.json(response, { status: 201 });
}

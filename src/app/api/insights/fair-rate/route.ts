import { NextResponse } from "next/server";
import { estimateProfitability, requiredPieceRatePaise } from "@/lib/insights";
import { parseBody } from "@/lib/api";
import { fairRateEstimateSchema, fairRateTargetSchema } from "@/lib/validation";

// Pure calculator — no DB, no session needed. Two modes selected by `mode`.
export async function POST(req: Request) {
  const json = await req.json().catch(() => null);
  if (!json || typeof json !== "object" || !("mode" in json)) {
    return NextResponse.json({ error: "mode is required: 'estimate' or 'target'" }, { status: 400 });
  }

  if (json.mode === "estimate") {
    const parsed = fairRateEstimateSchema.safeParse(json);
    if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });
    return NextResponse.json(estimateProfitability(parsed.data));
  }

  if (json.mode === "target") {
    const parsed = fairRateTargetSchema.safeParse(json);
    if (!parsed.success) return NextResponse.json({ error: "Validation failed", issues: parsed.error.issues }, { status: 400 });
    return NextResponse.json({ requiredUnitRatePaise: requiredPieceRatePaise(parsed.data) });
  }

  return NextResponse.json({ error: "mode must be 'estimate' or 'target'" }, { status: 400 });
}

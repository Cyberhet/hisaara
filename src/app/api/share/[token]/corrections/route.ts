import { NextResponse } from "next/server";
import { getAgreementByShareToken, suggestCorrection } from "@/lib/repo/agreements";
import { parseBody, notFound } from "@/lib/api";
import { correctionSchema } from "@/lib/validation";
import { withIdempotency } from "@/lib/repo/idempotency";

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const parsed = await parseBody(req, correctionSchema);
  if ("error" in parsed) return parsed.error;
  const agreement = getAgreementByShareToken(token);
  if (!agreement) return notFound("Link not found or expired");

  const oldValue = String(agreement[parsed.data.field as keyof typeof agreement] ?? "");
  let result;
  try {
    result = withIdempotency(`correction:suggest:${agreement.id}:contractor`, parsed.data.idempotencyKey, () => ({
      correction: suggestCorrection({
        agreementId: agreement.id,
        suggestedBy: "contractor",
        field: parsed.data.field,
        oldValue,
        newValue: parsed.data.newValue,
        reason: parsed.data.reason,
      }),
    }));
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_correction_value") {
      return NextResponse.json({ error: "Invalid value for this field" }, { status: 400 });
    }
    throw error;
  }
  return NextResponse.json(result.response, { status: result.created ? 201 : 200 });
}

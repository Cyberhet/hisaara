import { NextResponse } from "next/server";
import { getAgreementByShareToken, suggestCorrection } from "@/lib/repo/agreements";
import { parseBody, notFound } from "@/lib/api";
import { correctionSchema } from "@/lib/validation";

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const parsed = await parseBody(req, correctionSchema);
  if ("error" in parsed) return parsed.error;
  const agreement = getAgreementByShareToken(token);
  if (!agreement) return notFound("Link not found or expired");

  const oldValue = String(agreement[parsed.data.field as keyof typeof agreement] ?? "");
  const correction = suggestCorrection({
    agreementId: agreement.id,
    suggestedBy: "contractor",
    field: parsed.data.field,
    oldValue,
    newValue: parsed.data.newValue,
    reason: parsed.data.reason,
  });
  return NextResponse.json({ correction }, { status: 201 });
}

import { NextResponse } from "next/server";
import { acknowledgeAgreement, getAgreementByShareToken } from "@/lib/repo/agreements";
import { notFound } from "@/lib/api";

export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!getAgreementByShareToken(token)) return notFound("Link not found or expired");
  const agreement = acknowledgeAgreement(token);
  return NextResponse.json({ agreement });
}

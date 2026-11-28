import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";

export const WORKER_COOKIE = "hisaara_worker";

// Assigns every browser its own worker id so demo sessions never collide,
// without requiring a login step before the voice flow can be used.
export function middleware(req: NextRequest) {
  const existing = req.cookies.get(WORKER_COOKIE)?.value;
  if (existing) return NextResponse.next();

  const res = NextResponse.next();
  res.cookies.set(WORKER_COOKIE, randomUUID(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

export const config = {
  matcher: "/((?!_next/static|_next/image|favicon.ico).*)",
};

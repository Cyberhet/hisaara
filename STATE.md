# HISAARA — implementation state

Last updated: 2026-11-29

## Done (real, tested)
- Next.js 16 + TS + Tailwind scaffold, cacheComponents disabled.
- SQLite schema (`src/lib/schema.sql`) covering workers, contractors,
  agreements, agreement_events (Work Fingerprint), deliveries, payments,
  payment_claims, rate_claims, corrections, notifications, expenses,
  work_sessions, savings_goals/contributions, budgets, idempotency_keys.
- `src/lib/money.ts` — integer-paise helpers.
- `src/lib/ids.ts` — UUIDs + unguessable tokens for share/receipt links.
- `src/middleware.ts` + `src/lib/session.ts` — cookie-based isolated demo
  sessions, no login.
- `src/lib/parser.ts` + `src/lib/numberWords.ts` — deterministic multilingual
  (Hindi/Hinglish/English/basic Gujarati) voice-intent parser. Produces
  proposals only, never mutates state.
- `src/lib/drift.ts` — Promise Drift / Hisaab Milao discrepancy math.
- `src/lib/insights.ts` — True Earnings + Fair Rate Calculator math.
- `src/lib/whatsapp.ts`, `src/lib/upi.ts` — real deep-link builders (no
  simulated sending).
- `src/lib/repo/workers.ts` — worker CRUD.
- Unit tests (vitest): `test/unit/parser.test.ts`, `test/unit/demo-math.test.ts`
  — all 14 passing, numbers match the mandatory demo script exactly
  (₹720 agreement → ₹630 earned → ₹330 outstanding → ₹120 rate discrepancy →
  ₹100 payment discrepancy → ₹0 after settlement → ₹71.25/hr effective).

## Fixed bugs worth remembering
- `VoiceMic`'s speech-recognition support detection caused a real SSR/CSR
  hydration mismatch (lazy `useState(() => Boolean(window...))` differs by
  definition between server and browser). Fixed: always start `supported =
  true` on both sides, correct it in the existing mount effect. Any future
  browser-feature-detection state must follow this pattern, never branch
  initial render on `typeof window`.
- `middleware.ts` → renamed to `proxy.ts` (Next 16 convention). Also fixed a
  real crash: Edge runtime doesn't support `node:crypto`; `proxy.ts` is
  Node-runtime by default in Next 16 so this is no longer an issue, but
  don't reintroduce a `middleware.ts` file.
- Playwright e2e test initially looked like it had found an app bug (clicks
  fired back-to-back weren't completing their POSTs), but the actual cause
  was the test's own `speak()` helper returning before the
  `/api/voice/parse` round trip (and its render) finished, so the next
  click raced a stale DOM. Fixed in the test by waiting for that response.
  No app code changed for this one — worth remembering so it's not
  "fixed" twice.

## Not started yet
- Repo layer for agreements/payments/deliveries/claims/corrections/
  notifications/expenses/savings/budgets.
- All API routes.
- All UI (onboarding, home, work, speak, money, more, share portal, receipts,
  disputes, expenses, savings, notifications, insights) + design system +
  bottom nav + animated mic component.
- QR code rendering (UPI + receipt verification) — lib exists, no UI yet.
- WhatsApp import, Receipt OCR (P1/P2 — not started).
- Docker (Dockerfile, docker-compose.yml, .env.example).
- Playwright e2e covering the full mandatory demo flow.
- Requirements traceability matrix, README, pitch deck outline.

## Key numbers locked by tests (don't drift from these)
- Agreement: 40 kurte × ₹18 = ₹720 (72000 paise).
- After 35 delivered, ₹300 received: earned ₹630, outstanding ₹330, 5 pieces left.
- Conflicting rate ₹15 → discrepancy ₹120 (= (18-15)×40).
- Conflicting payment claim ₹400 → discrepancy ₹100 (= |300-400|).
- Settlement ₹330 → outstanding ₹0.
- ₹60 work expense + 8 hours on ₹630 gross → ₹71.25/hr effective (groceries
  excluded from the work-expense deduction).

## Decisions worth remembering
- `cacheComponents`/Cache Components turned OFF in next.config.ts — app is
  fully dynamic, that feature would only add Suspense/`"use cache"` ceremony.
- better-sqlite3 chosen over a server DB for reliability/simplicity per spec
  ("simple, reliable architecture"); native build scripts approved via
  `npm approve-scripts`.
- Payment "direction" (gave vs received) is ambiguous in isolation — parser
  emits a direction-agnostic `payment_amount` intent; which ledger it hits
  (worker's own recording vs a contractor's conflicting claim) is decided by
  *which channel* the utterance came in on (own app vs contractor share
  link), not by the parser.

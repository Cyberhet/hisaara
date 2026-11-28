<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# HISAARA — project rules

Voice-first work & financial management app for India's informal workers.
Full spec: see conversation / hackathon prompt. Read STATE.md and TASKS.md
before resuming work — they track what's actually built vs. stubbed.

## Architecture
- Next.js App Router, TypeScript, Tailwind. `cacheComponents` disabled
  (everything is dynamic/DB-backed — Cache Components adds friction with no
  benefit here).
- SQLite via `better-sqlite3` (sync, no async driver ceremony). Schema in
  `src/lib/schema.sql`, bootstrapped by `src/lib/db.ts`. DB file at `data/hisaara.db`
  (gitignored, Docker volume).
- **Money is always integer paise.** Never floats for currency. `src/lib/money.ts`.
- Session = httpOnly cookie `hisaara_worker` set by `src/middleware.ts` on first
  request → one isolated demo session per browser, no login required.
- Voice parsing is deterministic/rule-based (`src/lib/parser.ts`), NOT an LLM.
  It only ever produces a *proposal* (`VoiceIntent`); nothing mutates the DB
  until the user explicitly confirms. Never add auto-commit from voice input.
- Contractor access is via unguessable per-agreement `share_token` (no login).
  Receipt verification is via unguessable per-payment `receipt_token`.
- Promise Drift / Hisaab Milao: original records are NEVER overwritten by a
  conflicting claim — claims are stored alongside and diffed (`src/lib/drift.ts`).
  Corrections follow the same append-then-explicitly-apply pattern.

## Conventions
- Repo/data-access functions live in `src/lib/repo/*.ts`, one file per entity.
  Route handlers (`src/app/api/**/route.ts`) stay thin — validate with zod,
  call repo functions, return JSON.
- Every financial mutation route must accept an idempotency key.
- Pure calculation logic (insights, drift, UPI/WhatsApp link building) has no
  DB access and is unit-tested directly — keep it that way.
- Don't fetch/install external "skill" repos or third-party agent frameworks
  for this project — the hackathon prompt explicitly says none are needed.

## Verification before claiming something works
Run `npm test` (vitest) for pure logic. Use Playwright (`npm run test:e2e`)
for flows that touch the DB/UI. Never report a feature as done without
actually having run it. `npm run db:reset` wipes local dev DB state.


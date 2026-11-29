# HISAARA — implementation state

Last updated: 2026-11-29

## Done (verified)
- Next.js 16 App Router + TS/Tailwind; `cacheComponents` off. SQLite via
  `better-sqlite3`, schema embedded as a TS module (`src/lib/schema.ts`) so
  standalone/Docker builds don't depend on a loose `.sql` file.
- Cookie-isolated demo sessions (`proxy.ts` + `src/lib/session.ts`), no login.
- Integer-paise money helpers; unguessable share/receipt tokens.
- Deterministic multilingual parser (`src/lib/parser.ts`) — Hindi/Hinglish/
  English/basic Gujarati. Intents: create (incl. multiple orders per
  utterance), delivery, payment, rate, self-correction, expense, work hours,
  balance/earnings/expense/pending/contractor queries, savings goal, reminder,
  payment request, clarification. Proposals only; no auto-commit.
- Voice API enriches intents with DB context: contractor-name and
  most-recent-agreement matching, spoken answers from real ledger/expense data.
- Repos/APIs: agreements, ledger, Work Fingerprint, claims, corrections,
  self-correct (append-then-apply), duplicate-payment warning (soft),
  deliveries, payments, notifications, expenses, work sessions, savings,
  budgets, insights, reminders, UPI/WhatsApp links, receipts, idempotency.
- All pages: onboarding, home, work, work/[id], speak, money, money/[id],
  share/[token], receipts/[token], disputes, expenses, insights, savings,
  notifications, more (incl. reminders list with Done action), design system,
  animated mic with typed fallback. `/work` has per-contractor totals and a
  deadline form that creates a linked reminder; `/speak` has WhatsApp
  paste-import. `agreements.due_at` migrates existing DBs in place.
- Docker: multi-stage image, named volume, no required env vars.
- Tests: `npm test` 33 unit, `npm run test:e2e` 6 Playwright tests (full demo
  + voice/WhatsApp/deadline extensions), `tsc --noEmit`, `eslint`,
  `npm run build` all green on the final tree. Schema migration verified
  against an old DB.
- Adversarial API hardening: atomic per-worker idempotency, validated/bounded
  mutations, narrow public receipt payload, session UUID validation, DB CHECKs.
- Docker image rebuilt after the schema change and `docker compose up`
  smoke-tested (parse → agreement → deadline → linked reminder → spoken query,
  all pages 200).
- Final deliverables in `submission/`: 16-slide selectable-text
  `HISAARA-pitch-deck.pdf` (source `deck.html`, renderer
  `scripts/render-deck.mjs`), 178 s narrated 1080p30 `HISAARA-demo.mp4`
  (real app filmed in a phone frame, neural `edge-tts` voiceover, burned-in
  captions + `HISAARA-demo.srt`; pipeline `npm run demo`, sources in
  `scripts/demo/`), exact transcript, manual mic procedure,
  traceability, test report and checklist. Market figures sourced in
  `docs/market-research-final.md`.

## Known gaps (honest)
- Gujarati coverage is a small keyword set; native Devanagari/Gujarati
  sentences and future-tense promises are not reliably parsed. Every mutation
  still needs an explicit confirm, but live demos should use the documented
  Hinglish phrases. No Receipt OCR; no provider verification webhook; no
  background push/offline speech (P2).
- No multi-device sync, no login beyond session-cookie capability, share links
  cannot be revoked, and desktop uses a centred mobile-width layout.
- GitHub publication, YouTube upload, form submission and public deployment
  need the user's authorization; none was performed.

## Fixed bugs worth remembering
- `VoiceMic` browser-feature detection must never branch the initial render
  on `window` (real SSR/CSR hydration mismatch). Start `supported = true`,
  correct in the mount effect.
- Next 16 uses `proxy.ts`, not `middleware.ts`; it must stay Node-runtime
  (`node:crypto` is unavailable in Edge).
- The e2e `speak()` helper must await `/api/voice/parse` before the next
  click — otherwise the test races a stale DOM snapshot. Not an app bug.
- Multi-order utterances must not borrow a rate from a clause that describes
  a different contractor's order; ask for clarification instead.
- Soft duplicate-payment warnings deliberately don't block the second payment
  (idempotency keys already handle exact retries).

## Key numbers locked by tests (don't drift)
- 40 kurte × ₹18 = ₹720; 35 delivered + ₹300 received → earned ₹630,
  outstanding ₹330, 5 left; ₹15 rate claim → ₹120 discrepancy; ₹400 payment
  claim → ₹100; settle ₹330 → ₹0; ₹60 work expense + 8h → ₹71.25/hr.

## Decisions
- `cacheComponents` off — all pages dynamic/DB-backed.
- Confirmation before every voice-driven mutation; originals are never
  overwritten by disputes — claims/corrections are appended and diffed.
- No external "Ponytail" skill install: project rules explicitly forbid
  fetching third-party agent frameworks/skills for this repo.

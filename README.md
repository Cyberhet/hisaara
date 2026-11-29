# Hisaara

*Every Promise, Remembered.*

A voice-first work and financial management platform for India's informal
workers — home-based stitching, embroidery and packing workers who receive
verbal work agreements, manage multiple contractors, and need to track
partial payments, outstanding balances and disputes without paperwork.

Built for the Wispr × Scaler Hackathon by **Team Caffeinating**.

## Quick start

```bash
docker compose up
```

Open **http://localhost:3000**. No `.env` file, API keys, or signup is
required — the app persists to a local SQLite file and every browser gets
its own isolated session via a cookie set on first visit.

To run it without Docker:

```bash
npm install
npm run dev
```

## Try the mandatory demo script yourself

1. Open the app, onboard with any name.
2. Go to **Speak**, type (or say, with a real microphone):
   `Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka.` → confirm the ₹720 agreement.
3. Open **Work**, copy the share link, open it in a private/incognito tab
   (simulating the contractor, no login) and acknowledge it.
4. Back in **Speak**: `35 kurte de diye, 300 rupaye mile.` → confirm both
   the delivery and the payment. Outstanding becomes ₹330.
5. `Usne 15 rupaye ek ka bola tha.` → "Log rate claim" → check **Hisaab
   Milao** (the Disputes page): ₹120 discrepancy, original rate untouched.
6. `400 rupaye mile.` → "Log as a conflicting claim" → ₹100 discrepancy.
7. `330 rupaye mile.` → "Record as payment received" → outstanding is ₹0.
   Open the share link again to independently acknowledge the payment and
   view its receipt.
8. `60 rupaye kaam ka kharcha, 120 rupaye grocery aur aath ghante kaam.` →
   confirm the two expenses and the hours → **Insights** shows ₹71.25/hr
   effective earnings.

This exact sequence is also automated end-to-end in
`test/e2e/demo-script.spec.ts` (see Testing below).

## Architecture

- **Next.js 16 (App Router) + TypeScript + Tailwind v4.** `cacheComponents`
  is deliberately off — everything here is dynamic, DB-backed state.
- **SQLite via `better-sqlite3`** — synchronous, no server process, one
  file (`src/lib/schema.ts`) defines the whole schema. Money is always
  stored as **integer paise**, never floats.
- **No login.** A cookie set by `src/proxy.ts` on first visit gives each
  browser its own isolated worker identity — this is also how "isolated
  demo sessions" are satisfied without extra setup.
- **No LLM / third-party AI provider.** Voice transcripts are parsed by a
  deterministic, rule-based, auditable parser
  (`src/lib/parser.ts` + `src/lib/numberWords.ts`) covering Hindi, Hinglish,
  English, and a basic Gujarati keyword set. The parser only ever produces
  a *proposal* — nothing is written to the database until the user
  explicitly confirms it on screen (and the app speaks the result back via
  the Web Speech Synthesis API).
- **Contractors never need an account.** Each agreement has an unguessable
  `share_token`; each payment has an unguessable `receipt_token`. Both are
  server-authorized per-request, independent of the worker's session.
- **Promise Drift / Hisaab Milao never overwrite history.** A conflicting
  rate or payment claim is stored *alongside* the original and diffed
  (`src/lib/drift.ts`) — the agreement's original terms are only ever
  changed through an explicit, logged correction.
- Repo/data-access code lives in `src/lib/repo/*.ts`; route handlers in
  `src/app/api/**/route.ts` stay thin (validate with zod, call a repo
  function, return JSON) — the same routes serve the authenticated worker
  app, the public contractor share link, and the public receipt page.

See `AGENTS.md` for conventions and `STATE.md` / `TASKS.md` for what's
actually built versus stubbed.

## Testing

```bash
npm test          # vitest — parser + money math, exact demo-script numbers
npm run test:e2e  # playwright — full demo script through the real UI
```

Both suites are green as of this commit. The e2e test drives two separate
browser contexts (worker + contractor) through the real app, using the
typed-text fallback in place of a microphone (headless Chromium has none),
and asserts every number in the mandatory demo script.

## Requirements traceability

Evidence-based, not just checkboxes — ✅ built & verified, 🟡 partially
built, ⬜ not built.

| # | Required feature | Status | Evidence |
|---|---|---|---|
| 1 | Voice engine (real mic, Hindi/Hinglish/English, Gujarati *where supported*, transcription, structured extraction, spoken confirmation, typed fallback) | 🟡 | `src/components/VoiceMic.tsx` (Web Speech API mic + TTS, typed fallback), `src/lib/parser.ts` + `test/unit/{parser,voice-extensions}.test.ts` (multi-order parsing, spoken clarification, self-correction, queries). basic Gujarati covers romanized orders, script keywords and digits; spoken number-words with multipliers ("chaalis", "paanch sau", "ek hazaar") and mixed Hinglish/English orders are covered in `test/unit/voice-adversarial.test.ts`, not full grammar; unrecognized free-form text is surfaced for retyping rather than full dialogue. |
| 2 | Living Promise (voice→agreement, shareable link, contractor ack/correct without install) | ✅ | `src/lib/repo/agreements.ts:createAgreement`, `src/app/share/[token]/page.tsx`, e2e test steps 2–3 |
| 3 | Work Fingerprint (chronological history) | ✅ | `agreement_events` table, `src/components/Timeline.tsx`, `src/lib/eventText.ts` |
| 4 | Payment management (partial/advance, requests, UPI QR, cash ack) | ✅ | `src/app/money/[id]/page.tsx`, `src/lib/upi.ts`, `src/components/QrCode.tsx` |
| 5 | Digital receipts (shareable, downloadable-via-link, verification QR, status tiers) | 🟡 | `src/app/receipts/[token]/page.tsx`. Worker-recorded and mutually-acknowledged tiers are real; `provider_verified` exists as a schema value but nothing currently sets it — no payment-provider webhook was built (correctly out of scope: spec forbids treating a QR scan/click as proof of payment) |
| 6 | WhatsApp (real prefilled links, not simulated) | ✅ | `src/lib/whatsapp.ts`, wired into `/work/[id]` and `/money/[id]` — real `wa.me` links, user taps Send themselves |
| 7 | Notifications (persistent center, ack/payment/dispute alerts) | ✅ | `src/lib/repo/notifications.ts`, `/notifications` page; voice-created and deadline-linked reminders on `/more` with a Done action (`test/e2e/voice-extensions.spec.ts`). |
| 8 | Promise Drift Detector | ✅ | `src/lib/drift.ts:rateDiscrepancyPaise`, `/disputes` page, `test/unit/demo-math.test.ts` (exact ₹120 case), e2e step 5 |
| 9 | Hisaab Milao | ✅ | `src/lib/drift.ts:paymentDiscrepancyPaise`, `/disputes` page, exact ₹100 case tested, e2e step 6 |
| 10 | Expense management (voice-recorded, categories, history, insights) | ✅ | `src/lib/repo/expenses.ts`, `/expenses` page, voice `expense` intent, e2e step 8 |
| 11 | Savings and budgeting | ✅ | `src/lib/repo/savings.ts`, `/savings` page — goals + contributions, and per-category monthly budgets with current-month spend tracked from real expense data |
| 12 | True Earnings | ✅ | `src/lib/insights.ts:trueEarnings`, `/insights` page, exact ₹71.25/hr case in `test/unit/demo-math.test.ts` and e2e |
| 13 | Fair Rate Calculator (both profitability estimate and target-rate modes) | ✅ | `src/lib/insights.ts:estimateProfitability` / `requiredPieceRatePaise`, both modes on `/insights` |
| 14 | Receipt OCR | ⬜ | Not attempted — scoped out under deadline rather than shipped half-working |
| 15 | WhatsApp import (paste message → proposal) | ✅ | Paste box on `/speak` strips the export prefix and feeds the same confirmable proposal flow; `test/e2e/voice-extensions.spec.ts` pastes a real-format message and creates the agreement |
| 16 | Work management (delivery progress, deadlines, contractor summaries, pending tasks) | ✅ | `/work` shows delivery progress, due dates, per-contractor totals/outstanding and a deadline form that creates a linked reminder; spoken pending-work answers come from real data |
| 17 | Financial voice assistant | 🟡 | Answers outstanding/earnings/spend/pending-work and named-contractor balance questions from real stored data, spoken via TTS; still rule-based, not arbitrary natural language |

| Hackathon requirement | Status | Evidence |
|---|---|---|
| Public GitHub repository | ⬜ | User chose to keep the repo private — intentionally not published |
| ≥300 lines of original code | ✅ | ~5,200 lines across `src/` (app + lib), ~435 lines of tests, 33 API routes, 16 pages — `find src -name "*.ts*" \| xargs wc -l` |
| Dockerfile + docker-compose.yml | ✅ | `Dockerfile`, `docker-compose.yml` |
| `docker compose up` starts the app | ✅ | Verified: container boots, full demo sequence reproduced via the exposed port, data persists across a restart; re-verified after the deadline-schema change (deadline API, linked reminder, spoken query, all pages 200) |
| Exposes the actual port | ✅ | `3000:3000` in `docker-compose.yml` |
| Main screen loads with no API keys/.env | ✅ | Verified — `.env.example` documents that nothing is required |
| `.env.example` documents every env var | ✅ | `.env.example` — only optional vars exist, all documented |
| Genuine voice input (not simulated) | ✅ | Real `SpeechRecognition` against the device microphone in `VoiceMic.tsx`; e2e tests use the always-present typed fallback only because headless Chromium has no microphone hardware, not because voice is faked |
| YouTube demo ≤3 min | ✅ | `submission/HISAARA-demo.mp4` — 1080p30, 178 s (2m58s), H.264 + stereo AAC, burned-in captions plus a `.srt`; neural voiceover (`en-US-BrianMultilingualNeural`). The app is filmed live in a phone frame — every number on screen is produced by the real app during the take. Exact transcript in `submission/DEMO-SCRIPT.md`; pipeline is `npm run demo` (`scripts/demo/`). The recording uses the typed fallback (disclosed); real-mic steps are in `submission/MANUAL-VOICE-VERIFICATION.md`. Upload needs your account |
| Pitch deck (problem/solution/market/dependencies/risk/GTM) | ✅ | 16-slide `submission/HISAARA-pitch-deck.pdf` (source `submission/deck.html`), selectable text, no placeholders; sourced figures in `docs/market-research-final.md` and `docs/pitch-research.md`; targets labelled as proposed, not traction |
| Public deployment (bonus) | ⬜ | Not deployed |

## What's deliberately not built

- Automated WhatsApp Business integration, verified payment-provider
  webhooks, background push notifications, offline speech — all explicitly
  P2 in the spec.
- Anything that would require fabricating test results, market research,
  or deployment claims that aren't true yet.

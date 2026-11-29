# HISAARA — requirements traceability (final audit)

Classification: **WORKING** = built and exercised in tests/UI · **PARTIAL** =
core path works with a documented limit · **MISSING** = not built ·
**CONFIGURATION REQUIRED** = code exists but needs user/hardware/service setup.

| Feature | Status | Evidence / limit |
|---|---|---|
| Multi-turn conversational voice | PARTIAL | `src/lib/parser.ts` + `src/app/api/voice/parse/route.ts`: clarification, follow-up references resolved from DB, TTS answers. Rule-based, not open-domain dialogue. Native-script Devanagari/Gujarati sentences and future-tense promises ("kal 500 mile") are not reliably classified; every mutation still requires an explicit confirm. |
| Context-aware financial queries | WORKING | `test/unit/voice-extensions.test.ts`, `/api/voice/parse`; answers computed from ledger/expenses (`src/lib/insights.ts`). |
| Contractor acknowledgment | WORKING | `/share/[token]`, `test/e2e/demo-script.spec.ts` step 3. |
| WhatsApp sharing and import | WORKING | `src/lib/whatsapp.ts` real `wa.me` links; `/speak` paste-import strips export prefixes (e2e covered). |
| Payment requests | WORKING | `/money/[id]` prefilled request + voice `payment_request` intent. |
| UPI QR generation | WORKING | `src/lib/upi.ts`, `src/components/QrCode.tsx`; needs a UPI VPA entered on `/money` (user configuration). QR is a hand-off, never proof of payment. |
| Receipt verification links | WORKING | `/receipts/[token]` with verification QR; worker-recorded and mutually acknowledged tiers. |
| Notification center | WORKING | `/notifications`, persistent DB-backed alerts. |
| Payment reminders | WORKING | `/api/reminders`, `/more` Done action; voice-created and deadline-linked reminders. |
| Delivery deadlines | WORKING | `agreements.due_at`, in-place DB migration, `/work` deadline form. |
| Promise Drift Detector | WORKING | `src/lib/drift.ts`, `/disputes`, exact ₹120 case in unit + e2e tests. |
| Hisaab Milao | WORKING | `src/lib/drift.ts`, exact ₹100 case; claims appended, originals preserved. |
| Expense tracking | WORKING | Voice proposal → confirm, `/expenses`, categories, month-wise budgets. |
| Savings | WORKING | Goals/contributions on `/savings`. |
| Budgets | WORKING | Per-category monthly limits from real expense data, `/savings`. |
| True Earnings | WORKING | `src/lib/insights.ts`, exact ₹71.25/hr test; only work costs reduce earnings. |
| Fair Rate Calculator | WORKING | Both modes on `/insights` (`estimateProfitability`, `requiredPieceRatePaise`). |
| Receipt OCR | MISSING | Deliberately out of scope: no reliable offline OCR without a heavy native/cloud dependency; manual receipt links + verification QR ship instead. |
| Offline drafts | MISSING | Deferred P2: web app requires a live connection; proposals are never auto-committed. |
| Hindi / Gujarati / English | PARTIAL | Hinglish/English broad keyword coverage; Gujarati covers romanized orders, script keywords and digits, not full grammar (`test/unit/voice-adversarial.test.ts`). Full Devanagari/Gujarati phrases currently fall back to "unrecognized" — use the romanized demo phrases live. |
| Genuine microphone input | CONFIGURATION REQUIRED | `src/components/VoiceMic.tsx` uses browser `SpeechRecognition`; needs mic permission + supported browser. Headless tests use the always-visible typed fallback. See `submission/MANUAL-VOICE-VERIFICATION.md`. |

## Hackathon checks

| Requirement | Status | Evidence |
|---|---|---|
| Voice-first product | PARTIAL | Real Web Speech API path + typed fallback; spoken numbers/multi-order/claims tested. Full grammar and offline speech are out of scope. |
| ≥300 lines original code | WORKING | ~5,200 lines in `src/`, ~460 in `test/`. |
| Dockerfile + compose | WORKING | `Dockerfile`, `docker-compose.yml`; rebuilt and smoke-tested after schema changes. |
| `docker compose up`, exposed port, no keys | WORKING | Port `3000:3000`; no required env vars; `.env.example` documents all optional vars. |
| Private GitHub repo | CONFIGURATION REQUIRED | User chose to keep it private; publication authorized only on explicit instruction. |
| Pitch deck PDF | WORKING | `submission/HISAARA-pitch-deck.pdf`, 16 slides, 7,057 extractable chars, sourced figures, no traction claims; verified via `scripts/render-deck.mjs`. |
| Demo ≤3 min | WORKING | `submission/HISAARA-demo.mp4` (178 s / 2m58s, 1080p30, neural voiceover, captions + `.srt`); timecoded transcript in `submission/DEMO-SCRIPT.md`. |
| Adversarial API hardening | WORKING | `test/unit/backend-hardening.test.ts`, `test/unit/db-migration.test.ts`: atomic per-worker idempotency, bounded/validated mutations, narrow public receipt payload, DB CHECKs. |
| YouTube upload / form submission | CONFIGURATION REQUIRED | Needs user account/authorization; deliberately not done. |
| Public deployment bonus | MISSING | Not deployed; Dockerfile ready. |

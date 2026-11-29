# HISAARA — tasks

Priorities per hackathon spec: P0 must be complete+tested before P1/P2.

## P0 (complete, verified)
- [x] Scaffold, DB schema, money/session/parser/drift/insights libs.
- [x] Repo + API layer for every entity, voice/parse, share, receipts.
- [x] Design system, animated mic, typed fallback, all pages.
- [x] WhatsApp links + UPI QR + receipt verification QR.
- [x] Docker (no secrets required, persistent volume, live demo verified).
- [x] Playwright e2e of the mandatory demo (worker + contractor contexts).
- [x] README with setup + evidence-based requirements traceability.

## P1 (voice engineering done; remaining polish)
- [x] Savings goals/contributions + per-category monthly budgets UI.
- [x] True Earnings + Fair Rate Calculator.
- [x] Voice: multi-order parsing, contractor-name references, clarification,
      self-correction, savings/reminder/payment-request intents, spoken
      earnings/expense/pending/contractor answers, duplicate-payment warning.
- [x] Reminder repo/API + list/Done UI on `/more`.
- [x] WhatsApp paste-import UI on `/speak` (prefix stripping + same proposal flow).
- [x] `agreements.due_at` with in-place DB migration + deadline form and
      linked reminders on `/work`.
- [x] Contractor summary rollup on `/work`.
- [x] Unit tests (33, incl. adversarial voice + backend hardening) and e2e (6) covering all new flows.
- [x] Gujarati voice keywords (romanized orders + script keywords/digits);
      full grammar remains out of scope.
- [x] Receipt OCR evaluated and honestly left out of scope (MISSING); manual receipt links + verification QR ship instead.

## P2 (explicitly lower priority per spec)
- [ ] Automated WhatsApp Business integration.
- [ ] Verified payment-provider webhooks.
- [ ] Background push notifications.
- [ ] Advanced offline speech handling.

## Deliverables beyond code
- [ ] Public GitHub repo (user chose to keep it private; needs explicit authorization).
- [x] Pitch deck PDF — `submission/HISAARA-pitch-deck.pdf` (16 slides,
      selectable text, no placeholders, sourced figures; source `submission/deck.html`).
- [x] Demo recording — `submission/HISAARA-demo.mp4` (178 s / 2m58s, 1080p30,
      H.264 + stereo AAC, neural voiceover, burned-in captions + `.srt`); the
      app is filmed live in a phone frame on a branded stage. Exact transcript
      `submission/DEMO-SCRIPT.md`; pipeline `npm run demo` (`scripts/demo/`).
      YouTube upload still needs your account.
- [x] Submission package — `submission/SUBMISSION-CHECKLIST.md`, `TEST-REPORT.md`,
      `FINAL-HANDOFF.md`, `REQUIREMENTS-TRACEABILITY.md`, `MANUAL-VOICE-VERIFICATION.md`.
- [ ] Public deployment (bonus; needs authorization).

## Always before marking something done
- Run `npm test`, `npm run test:e2e`, `tsc`, `eslint`, `npm run build`.
- Actually click through the flow — don't claim UI works without seeing it.
- Update STATE.md with what's real vs. stubbed.

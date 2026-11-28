# HISAARA — tasks

Priorities per hackathon spec: P0 must be complete+tested before P1/P2.

## P0 (in progress)
- [x] Project scaffold, DB schema, money/session/parser/drift/insights libs.
- [ ] Repo layer: agreements, deliveries, payments, claims, corrections,
      notifications, expenses, work_sessions.
- [ ] API routes for all of the above + voice/parse + share/[token] +
      receipts/[token].
- [ ] Design system (Tailwind theme: ivory/emerald/sage/forest-ink palette,
      editorial type, bottom nav).
- [ ] VoiceMic component (Web Speech API SpeechRecognition + SpeechSynthesis,
      typed fallback, confirmation step before any mutation).
- [ ] Pages: onboarding, home, work, work/[id] (Work Fingerprint timeline),
      speak, money, share/[token] (contractor portal), receipts/[token],
      disputes (Promise Drift + Hisaab Milao), expenses, notifications, more.
- [ ] WhatsApp share links wired into payment requests/receipts/reminders.
- [ ] UPI QR rendering (payment request + verification).
- [ ] Dockerfile + docker-compose.yml + .env.example; verify
      `docker compose up` serves the app with no secrets required.
- [ ] Playwright e2e of the full mandatory demo script end-to-end.

## P1 (after P0 fully works)
- [ ] Savings goals/contributions UI, budgets UI.
- [ ] True Earnings + Fair Rate Calculator UI (insights page).
- [ ] Deadlines, contractor summaries on /work.
- [ ] Receipt OCR (feasibility check first — may stay out of scope honestly).
- [ ] WhatsApp import (paste message → parsed agreement proposal).
- [ ] Additional localization polish.

## P2 (explicitly lower priority per spec)
- [ ] Automated WhatsApp Business integration.
- [ ] Verified payment-provider webhooks.
- [ ] Background push notifications.
- [ ] Advanced offline speech handling.

## Always before marking something done
- Run `npm test`.
- Actually click through the flow (or Playwright it) — don't claim UI works
  without seeing it render.
- Update STATE.md with what's real vs. stubbed.

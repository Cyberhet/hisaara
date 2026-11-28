# HISAARA — tasks

Priorities per hackathon spec: P0 must be complete+tested before P1/P2.

## P0 (in progress)
- [x] Project scaffold, DB schema, money/session/parser/drift/insights libs.
- [x] Repo layer: agreements, deliveries, payments, claims, corrections,
      notifications, expenses, work_sessions, savings/budgets.
- [x] API routes for all of the above + voice/parse + share/[token] +
      receipts/[token].
- [x] Design system (Tailwind theme: ivory/emerald/sage/gold/forest-ink
      palette, Fraunces+Inter editorial type, bottom nav w/ animated mic).
- [x] VoiceMic component (Web Speech API SpeechRecognition + SpeechSynthesis,
      typed fallback, confirmation step before any mutation).
- [x] Pages: onboarding, home, work, work/[id] (Work Fingerprint timeline),
      speak, money, money/[id], share/[token] (contractor portal),
      receipts/[token], disputes, expenses, notifications, more, insights,
      savings.
- [x] WhatsApp share links wired into agreement share + payment requests.
- [x] UPI QR rendering (payment request + receipt verification QR).
- [x] Dockerfile + docker-compose.yml + .env.example; verified
      `docker compose up` serves the app with zero env vars/secrets, the full
      demo flow works inside the container, and SQLite data survives a
      container restart via the named volume. Native better-sqlite3 binding
      is copied from the `deps` stage (not traced by Next's standalone
      output) so builder-host architecture can't cause a mismatch.
- [x] Playwright e2e of the full mandatory demo script end-to-end — drives
      the real UI (typed fallback, no mic in headless Chromium) across two
      browser contexts (worker + contractor), asserts every number from the
      spec. Passes deterministically (verified 4 consecutive runs).
- [ ] README with setup/deploy instructions + requirements traceability
      matrix with actual evidence (not just checkboxes).

## P1 (after P0 fully works)
- [x] Savings goals/contributions UI, budgets API (no dedicated budgets UI
      page yet — API exists, not surfaced).
- [x] True Earnings + Fair Rate Calculator UI (insights page).
- [ ] Deadlines, contractor summaries on /work.
- [ ] Receipt OCR (feasibility check first — may stay out of scope honestly).
- [ ] WhatsApp import (paste message → parsed agreement proposal).
- [ ] Additional localization polish (Gujarati coverage is minimal).

## P2 (explicitly lower priority per spec)
- [ ] Automated WhatsApp Business integration.
- [ ] Verified payment-provider webhooks.
- [ ] Background push notifications.
- [ ] Advanced offline speech handling.

## Deliverables beyond code (per spec) — not started
- [ ] Pitch deck PDF (needs real business input: market sizing, GTM,
      dependency risk — do not fabricate, draft with user).
- [ ] YouTube demo recording (≤3 min) + script.
- [ ] Requirements verification checklist with evidence.

## Always before marking something done
- Run `npm test`.
- Actually click through the flow (or Playwright it) — don't claim UI works
  without seeing it render.
- Update STATE.md with what's real vs. stubbed.

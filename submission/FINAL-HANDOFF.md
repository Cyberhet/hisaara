# HISAARA — final handoff

## What to share

Send the files in `submission/` — primarily the 16-slide
`HISAARA-pitch-deck.pdf` and the 2m46s narrated `HISAARA-demo.mp4`. Keep the
repository private unless you explicitly decide otherwise. The editable deck
source is `submission/deck.html`; the exact voiceover is in
`submission/DEMO-SCRIPT.md`.

## Five-minute review path

1. Open the deck; check slides 2–4 (sources), 6–11 (real screenshots), 12
   (transparent target math), 14 (impact *targets*, not results).
2. Play the demo; every screen is the real app. The typed fallback is disclosed
   — use `submission/MANUAL-VOICE-VERIFICATION.md` on your own mic before a
   live presentation.
3. Run `docker compose up --build`, open `http://localhost:3000`, onboard with
   any name, and follow the sequence in `README.md`.
4. Confirm with `submission/TEST-REPORT.md` and
   `submission/REQUIREMENTS-TRACEABILITY.md`.

## Honest framing for a live pitch

- Say "proposed pilot of 100 workers in Ahmedabad", not "100 users".
- Say "the prototype records spoken promises as confirmable proposals", not
  "an AI agent" — the parser is deterministic and rule-based by design.
- Say "UPI/WhatsApp are hand-offs and receipts are mutually acknowledged", not
  "we verify bank payments".
- Receipt OCR, offline drafts, provider webhooks and background push are not
  built; they are listed as future work, not implied.

## Known limitations from the final audit

- Native-script Devanagari/Gujarati sentences and future-tense promises are not
  reliably parsed; the worker sees the proposal before confirming, but a live
  demo should use the documented Hinglish phrases.
- A named-contractor clause can be matched to the most recent agreement; the
  confirm card shows the target, so check it before confirming.
- No multi-device sync, no auth beyond the unguessable demo-session cookie,
  and share links cannot yet be revoked.
- Desktop is a centred mobile-width layout; it is readable but not a wide
  dashboard.

## After handoff

Nothing has been published, uploaded or submitted. YouTube upload, form
submission, public repo and deployment each need your explicit go-ahead.

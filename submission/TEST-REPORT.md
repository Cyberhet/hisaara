# HISAARA — verification report

Date: 2026-11-29. Commands run from the repository root on the final tree.

| Check | Command | Result |
|---|---|---|
| Unit tests | `npm test -- --run` | **33 passed** across 6 files (parser, money, drift, insights, voice adversarial, backend hardening + DB migration) |
| End-to-end | `npm run test:e2e` | **6 passed** in 21.5 s — mandatory demo (worker + contractor contexts), clarification, WhatsApp paste-import, self-correction/named queries, contractor rollup + deadlines, reminders + duplicate-payment warning |
| TypeScript | `npx tsc --noEmit` | clean |
| Lint | `npx eslint src test --ext .ts,.tsx` | clean |
| Production build | `npm run build` | passed; 19 API routes and 16 pages compiled, Node proxy/middleware |
| Deck render | `node scripts/render-deck.mjs` | 16 slides, 434,067 bytes, 6,926 DOM text chars, no overflow, no missing screenshots; PDF has 16 pages and 7,057 extractable characters |
| Demo encode | `npm run demo` | 1920×1080 @30 fps, 178.0 s, H.264 + AAC 48 kHz stereo, 20.1 MB; true peak −0.9 dBFS, no clipping; all 17 narration lines verified within 60 ms of their marks; no pacing warnings |
| Docker | `docker compose up --build` (earlier commit `49f81d5`, re-checked after schema change) | boots on port 3000 with no env vars, full demo sequence reproduced, data persisted across restart |

## Not verified here

- Genuine device microphone: headless Chromium has no mic; the typed fallback
  is used in automated tests. The manual 2-minute procedure in
  `submission/MANUAL-VOICE-VERIFICATION.md` needs a human with a browser.
- Provider-side payment verification and OCR: not implemented; receipts use
  mutual acknowledgment plus a verification QR.
- External publication: repository stays private; no upload or form submission
  was performed.

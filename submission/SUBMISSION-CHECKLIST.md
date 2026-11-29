# HISAARA — submission package

Team: **Caffeinating** · Tagline: **Every Promise, Remembered.**
Prepared 2026-11-29. All artifacts below were generated locally from the
running application; no accounts were created, nothing was uploaded, purchased
or submitted externally.

## Final artifacts

| Artifact | Path | Verified |
|---|---|---|
| Pitch deck (16 slides, selectable text) | `submission/HISAARA-pitch-deck.pdf` | 16 pages, 424 KB, 7,057 extractable characters, no placeholders, ≤10 MB/30 pages |
| Editable deck source | `submission/deck.html` | Renders 16 `1280×720` slides via `node scripts/render-deck.mjs` |
| Narrated demo (1080p) | `submission/HISAARA-demo.mp4` | 1920×1080 @30fps, 178.0 s (2m58s), 20.1 MB, H.264 + stereo AAC, neural voiceover, burned-in captions |
| Demo subtitles | `submission/HISAARA-demo.srt` | 17 cues, verified within 60 ms of the spoken audio |
| Exact narration / shot script | `submission/DEMO-SCRIPT.md` | 17 narration lines, 17 on-screen beats, timecoded |
| Manual real-microphone procedure | `submission/MANUAL-VOICE-VERIFICATION.md` | 2-minute script; typed fallback is disclosed in the video |
| Feature classification | `submission/REQUIREMENTS-TRACEABILITY.md` | WORKING / PARTIAL / MISSING / CONFIGURATION REQUIRED |
| Verification results | `submission/TEST-REPORT.md` | Unit, e2e, type, lint, build, Docker |
| UI/UX audit screenshots | `submission/screenshots/audit-*.png` | 390×844 and 1440×900, all major screens |
| Film stills (1920×1080) | `submission/screenshots/film-*.png` | 9 frames extracted from the delivered `HISAARA-demo.mp4` itself |
| Market research register | `docs/market-research-final.md` | Sourced figures + conflicting-estimate caveats |
| Research sources | `docs/pitch-research.md` | Source list for the deck |

Originals also remain in `docs/` (`HISAARA-pitch-deck.pdf`, `HISAARA-demo.mp4`,
`deck.html`); the copies in `submission/` are the files to share.

## Integrity checks

- Numbers in the deck and video match the app's locked test fixtures:
  ₹720 order, ₹630 earned, ₹330 outstanding, ₹120 rate gap, ₹100 payment gap,
  ₹71.25/hour.
- Market slide labels 100 / 1,000 / 100,000 workers as **proposed targets** and
  ₹7.2 lakh / ₹72 lakh / ₹7.2 crore as wage flow represented, **not revenue or
  traction**. The 74M WIEGO headline is shown next to the narrower 41.9M
  estimate rather than blended with it.
- No invented partnerships, pilots, interviews, users, conversions or revenue.
- Payments are described as provider-verified only after mutual acknowledgment;
  a UPI QR or WhatsApp link is a hand-off, never proof.
- Voice input in the recorded demo uses the typed fallback for determinism.
  The video does **not** claim a real microphone was used; the separate manual
  procedure covers genuine mic verification.

## Not done (require explicit authorization)

- [ ] Publish the repository (user chose to keep GitHub repo private).
- [ ] Upload the demo to YouTube.
- [ ] Submit the hackathon form.
- [ ] Public deployment / domain purchase.
- [ ] Real-mic verification on the user's own device/browser.

## Rebuild commands

```
node scripts/render-deck.mjs      # submission/HISAARA-pitch-deck.pdf
npm run demo                      # neural voiceover → filmed take → final MP4 + SRT
                                  # (needs a prod server on :3301, see DEMO-SCRIPT.md)
```

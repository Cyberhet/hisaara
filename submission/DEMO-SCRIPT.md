# HISAARA — narrated demo film: script & transcript

Deliverable: `submission/HISAARA-demo.mp4` — 1920×1080, 30 fps, **2 m 58 s**,
H.264 + stereo AAC, ~20 MB. Subtitles: `submission/HISAARA-demo.srt`.

The app runs inside a phone frame on a branded stage; everything on the phone
is the **real application** driven live through its own UI, and every number
shown is produced by the app during the take — nothing is mocked or edited in.

- **Narration:** Microsoft Edge neural TTS, voice `en-US-BrianMultilingualNeural`.
- **Pacing:** narration is synthesised *first*, then the recorder paces each
  beat to the measured length of its line, so voice and picture stay locked.
  Verified: all 17 lines land within 60 ms of their marks.
- **Disclosure:** the recording drives the typed fallback, not a microphone —
  headless Chromium has no audio input. The genuine `SpeechRecognition` path is
  covered in `submission/MANUAL-VOICE-VERIFICATION.md`. Do not describe the
  recording as live microphone input.

## Transcript (exact narration, in order)

1. **[0:00]** Seventy-four million Indians work from home, paid by the piece, on nothing but a spoken promise. No contract. No receipt. No proof.
2. **[0:11]** When the contractor misremembers the rate, she has nothing to point at. Hisaara fixes that with the only tool she already has. Her voice.
3. **[0:21]** No signup, no password, no setup. She types her name, and she is in.
4. **[0:27]** One sentence. Rafiq bhai gave forty kurte, at eighteen rupees each. Hisaara handles Hindi, Hinglish, English and Gujarati, and does the arithmetic itself.
5. **[0:39]** And there is no language model in this. The parser is deterministic, auditable, and incapable of hallucinating a number into someone's ledger.
6. **[0:50]** Nothing is written until she confirms. Every command becomes a proposal she can reject.
7. **[0:57]** It is now a shared record, with an append-only Work Fingerprint. Every delivery, payment and claim lands on one timeline, and nothing on it is ever overwritten.
8. **[1:08]** Now the hard part of any two-sided product. Rafiq installs nothing. He opens a plain link, no app, no account, and acknowledges the same promise.
9. **[1:19]** Real work is partial. Thirty-five delivered, three hundred paid. One sentence, two proposals. Earned six hundred thirty, outstanding three hundred thirty.
10. **[1:32]** Then the disagreement. Rafiq says the rate was fifteen, and that he paid four hundred. Hisaara keeps both claims beside the original, never on top of it, and shows the gap.
11. **[1:44]** She records the final three hundred thirty, and the balance clears. Then the part most demos fake. A real UPI QR, and a real pre-filled WhatsApp request.
12. **[1:56]** Rafiq confirms from his side, and both of them hold the same receipt, carrying a QR anyone can verify independently.
13. **[2:05]** And the question nobody can answer for her. What does this work actually pay? Thread and travel count. Groceries do not. Seventy-one rupees twenty-five an hour.
14. **[2:17]** The Fair Rate Calculator runs both directions. Price a job before she accepts it, or work back from the pay she needs. A guess becomes a negotiating position.
15. **[2:28]** She can also just ask. Kitna bakaya hai. The answer is spoken back, computed live from the real ledger.
16. **[2:37]** All of it is real, and all of it is checked. Fifty-five hundred lines, thirty-six API routes, thirty-three passing tests, and an end-to-end run that drives both sides through this exact script. One command. No keys. No config.
17. **[2:53]** Hisaara. Every promise, remembered.

## On-screen beats

| # | Start | Section | On-screen headline |
|---|-------|---------|--------------------|
| 1 | 0:00 | Title card | HISAARA · Every Promise, Remembered. |
| 2 | 0:11 | The problem | A promise with no paper trail |
| 3 | 0:21 | One sentence in | No login. No forms. No API keys. |
| 4 | 0:27 | Living Promise | One sentence becomes an agreement |
| 5 | 0:39 | Under the hood | No LLM. On purpose. |
| 6 | 0:50 | Living Promise | Nothing is saved until she confirms |
| 7 | 0:57 | Work Fingerprint | An append-only history |
| 8 | 1:08 | The contractor side | The other side installs nothing |
| 9 | 1:19 | Partial work, partial pay | One sentence, two proposals |
| 10 | 1:32 | Promise Drift · Hisaab Milao | When the two sides disagree |
| 11 | 1:44 | Getting paid | A real UPI QR and a real WhatsApp request |
| 12 | 1:56 | Digital receipts | Both sides hold the same receipt |
| 13 | 2:05 | True Earnings | What the work actually pays |
| 14 | 2:17 | Fair Rate Calculator | Now she can negotiate with a number |
| 15 | 2:28 | Voice assistant | “Kitna bakaya hai?” |
| 16 | 2:37 | What we shipped | Built, tested, and reproducible |
| 17 | 2:53 | Title card | HISAARA · Every Promise, Remembered. |

## Re-recording

```bash
rm -rf data/video && mkdir -p data/video
npm run build
HISAARA_DATA_DIR=./data/video npx next start -p 3301   # prod build: no dev badge
npm run demo            # synthesise voice → record → mix & encode
```

Individual stages: `npm run demo:voice`, `demo:record`, `demo:build`.
`npm run demo:stage` renders two still frames for checking the layout without
filming a whole take.

The narrator can be changed with `DEMO_VOICE` (any `edge-tts` voice),
`DEMO_RATE` and `DEMO_PITCH`. `demo:build` **fails** if the film exceeds the
hackathon's 180-second cap.

Sources: narration, on-screen copy and UI actions all live in one file,
`scripts/demo/beats.mjs`.

# Real Microphone Verification

The demo video uses the **typed fallback** (Playwright with auto-typed text input), which is deterministic and reproducible. This document covers verifying the genuine `SpeechRecognition` API path.

## Setup

```bash
npm install
npm run build
npm run dev    # or: npx next start
```

Open **http://localhost:3000** in a **real browser with microphone access** (not headless Chromium).

## Test script (3 minutes)

1. **Onboarding**: Type your name, tap Get started.
2. **Speak**: Go to `/speak`. Tap the microphone button.
3. **Hindi**: Say **"Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka."** The app parses it and proposes ₹720. Confirm.
4. **Hinglish**: Say **"35 kurte de diye, 300 rupaye mile."** Two proposals. Confirm both.
5. **English**: Say **"Kitna bakaya hai?"** The app speaks back "Three hundred thirty rupees outstanding." — from the real ledger, not a script.
6. **Gujarati**: Say **"ત્રણ હજાર બચાવો ફોનના માટે"** (save three thousand for phone in Gujarati). Proposal appears. Confirm.

## What you're verifying

- ✅ Microphone permission flows.
- ✅ Live `SpeechRecognition` on the device.
- ✅ Parser handles mixed Hindi/Hinglish/English/Gujarati.
- ✅ Every proposal is confirmed before saving.
- ✅ Voice answers (spoken TTS replies) come from the real database.

## Notes

- **No internet required**: everything runs locally (SQLite + Web Speech API).
- **Audio output**: if TTS isn't heard, check system volume and browser audio permissions.
- **Recognized text**: the input box shows what the browser heard; if recognition is poor, speak more clearly or use the typed fallback.
- **Gujarati script**: the parser handles both romanized and native script; native script works for a few keywords (numbers and common work terms).

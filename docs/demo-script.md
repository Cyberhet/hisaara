# HISAARA — ≤3 minute demo recording script

Everything below is reproducible from the running app; the numbers match
`test/e2e/demo-script.spec.ts`. Use the typed fallback if headless/no mic —
the Web Speech API still works in a normal browser.

## Setup (before recording)
- `npm run db:reset`
- `npm run dev` → open `http://localhost:3000` in a clean browser profile.
- Two windows: worker (main) + contractor (separate/incognito profile, since
  sessions are cookie-isolated).
- Browser zoom 100%, notifications off, tabs tidy, cursor visible.

## 0:00–0:15 — Hook
*Say:* "India's home-based piece-rate workers agree terms by voice, but the
record lives in someone else's notebook. This is HISAARA — every promise,
remembered."

## 0:15–0:35 — Speak the Living Promise
- Worker → `/speak`, tap mic or type: **"Rafiq bhai ne 40 kurte diye, 18
  rupaye ek ka."**
- Show the proposal card: **40 kurte · ₹720**, then tap **Create agreement**.
- *Say:* "One sentence becomes a confirmable ₹720 agreement — nothing is
  saved until I confirm."

## 0:35–0:55 — Contractor acknowledges, no install
- Copy the share link from `/work/[id]`, open it in the contractor window.
- Tap **Acknowledge agreement**.
- *Say:* "Rafiq sees the same promise on a plain link and acknowledges it —
  no app, no login."

## 0:55–1:20 — Delivery + payment from real life
- Worker → `/speak`: **"35 kurte de diye, 300 rupaye mile."**
- Confirm **Record delivery**, then **Record as payment received**.
- Open the agreement: show **₹630 earned, ₹330 outstanding, 5 pieces left**.
- *Say:* "Thirty-five delivered, ₹300 received — earned and outstanding
  update from the same voice note."

## 1:20–1:50 — Promise Drift + Hisaab Milao
- `/speak`: **"Usne 15 rupaye ek ka bola tha."** → **Log rate claim**.
- `/speak`: **"400 rupaye mile."** → **Log as a conflicting claim**.
- `/disputes`: show **₹120** rate discrepancy and **₹100** payment discrepancy.
- *Say:* "When the rate and the payment are disputed, HISAARA keeps the
  original and shows the exact gap — ₹120 here, ₹100 there. Nothing is
  silently overwritten."

## 1:50–2:15 — Settle + receipt
- `/speak`: **"330 rupaye mile."** → confirm received payment.
- Contractor share link → **Confirm received** (last payment row), open the
  receipt link → show **₹330** and verification QR.
- *Say:* "Settlement clears outstanding to ₹0, and both sides can verify the
  same receipt."

## 2:15–2:40 — True Earnings
- `/speak`: **"60 rupaye kaam ka kharcha, 120 rupaye grocery aur aath ghante
  kaam."** → confirm both expenses + hours.
- `/insights`: show **₹71.25/hr** effective earnings.
- *Say:* "Only work costs count against earnings — groceries don't. Eight
  hours on ₹630 minus ₹60 of work expense is ₹71.25 an hour."

## 2:40–3:00 — Optional extensions (if time remains)
- `/speak` → **Paste a WhatsApp message**: paste a prefixed contractor
  message → **Import** → confirm proposal.
- `/work` → set a delivery deadline; `/more` → show the linked reminder and
  mark it **Done**.
- *Say:* "WhatsApp messages import as proposals, and deadlines bring their
  own reminders."

## Recording notes
- Keep each confirmation click visible — the proposal → confirm step is the
  safety story.
- Do not claim provider-verified payments, OCR, or user traction: none are
  implemented.
- After recording: trim pauses, caption the four money numbers, export ≤3 min.

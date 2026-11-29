# HISAARA — narrated demo script & transcript

Deliverable: `submission/HISAARA-demo.mp4` (1080p, ~2m40s, narrated).
Generated from the real UI by `scripts/record-demo.mjs`; narration by
`scripts/build-narration.mjs`. The typed fallback is used for deterministic
recording; the genuine microphone path is covered by
`submission/MANUAL-VOICE-VERIFICATION.md`.

## Transcript (exact narration, in order)

1. HISAARA — Every Promise, Remembered. Caffeinating · Ahmedabad, Gujarat.
2. I am Sunita, a home-based piece-rate worker in Ahmedabad.
3. I speak one sentence: forty kurte at eighteen rupees each.
4. Hisaara makes a proposal — seven hundred twenty rupees. Nothing is saved until I confirm.
5. I tap Create agreement. The Living Promise is now a shared record.
6. The Work Fingerprint keeps every delivery, payment and claim in one timeline.
7. Rafiq opens a plain link, with no app and no login, and acknowledges the same promise.
8. Acknowledged. That lands in my notification center.
9. The acknowledgment appears in my notification center.
10. Thirty-five delivered, three hundred received — two proposals from one voice note.
11. I confirm both. Earned six hundred thirty, outstanding three hundred thirty, five pieces left.
12. Rafiq says the rate was fifteen, and claims four hundred was paid.
13. Promise Drift shows a one hundred twenty rupee rate gap. Hisaab Milao shows a one hundred rupee payment gap.
14. The original record is never overwritten — both claims are kept and diffed.
15. The balance is settled. Outstanding is now zero.
16. Here is a UPI QR and a real prefilled WhatsApp payment request — not a simulation.
17. Rafiq confirms receipt on the shared link. Both sides now hold the same receipt.
18. The receipt carries a verification QR, so the record can be checked independently.
19. True Earnings counts only work costs: seventy-one rupees twenty-five paise an hour. Groceries are excluded.
20. The Fair Rate Calculator estimates this job, and can work backwards from a target hourly pay.
21. Kitna bakaya hai? Spoken answers come from the actual ledger, not a canned script.
22. Reminders and savings goals are voice proposals too — confirmed before they are saved.
23. HISAARA — Every promise, remembered.

## On-screen beats

| # | Screen | Caption | Narration |
|---|---|---|---|
| 1 | Title card | HISAARA · Every Promise, Remembered. | 1 |
| 2 | `/speak` | Sunita · home-based piece-rate worker | 2 |
| 3 | `/speak` | 40 kurte × ₹18 = ₹720 proposal | 3 |
| 4 | `/speak` | Nothing is saved until I confirm | 4 |
| 5 | `/speak` | Living Promise created | 5 |
| 6 | `/work/[id]` | Work Fingerprint · append-only timeline | 6 |
| 7 | `/share/[token]` | Rafiq opens a plain link — no app, no login | 7 |
| 8 | `/share/[token]` | Acknowledged by the contractor | 8 |
| 9 | `/notifications` | Notification center | 9 |
| 10 | `/speak` | Two proposals: 35 delivered · ₹300 received | 10 |
| 11 | `/speak` | ₹630 earned · ₹330 outstanding · 5 left | 11 |
| 12 | `/speak` | Claims: ₹15 rate · ₹400 payment | 12 |
| 13 | `/disputes` | Promise Drift ₹120 · Hisaab Milao ₹100 | 13–14 |
| 14 | `/speak` | Settled · outstanding ₹0 | 15 |
| 15 | `/money/[id]` | UPI QR + real prefilled WhatsApp request | 16 |
| 16 | `/share/[token]`, `/receipts/[token]` | Both sides confirm · verification QR | 17–18 |
| 17 | `/speak`, `/insights` | True Earnings · ₹71.25/hour | 19 |
| 18 | `/insights` | Fair Rate Calculator · estimate and target modes | 20 |
| 19 | `/speak` | Spoken answers come from the real ledger | 21 |
| 20 | `/speak` | Reminders and savings are voice proposals too | 22 |
| 21 | Title card | HISAARA · Every promise, remembered. | 23 |

## Re-recording

```
rm -rf data/demo
HISAARA_DATA_DIR=./data/demo npx next dev -p 3201
node scripts/record-demo.mjs        # raw UI video + narration timing markers
node scripts/build-narration.mjs    # macOS `say` narration → final MP4
```

Voice can be changed with `DEMO_VOICE` and speed with `DEMO_RATE`. Use a
fresh browser profile; no mic permission is needed for the typed recording.
Do not describe transcript injection as genuine microphone input — see the
manual verification file instead.

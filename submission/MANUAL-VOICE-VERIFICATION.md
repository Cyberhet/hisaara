# HISAARA — 2-minute manual microphone verification

Automated tests inject transcripts through the typed fallback because headless
Chromium has no microphone hardware. This procedure verifies the **real**
browser speech path on a laptop/phone. Nothing here changes data permanently —
use a fresh browser profile so the demo session is isolated.

**Setup (20s):** Chrome or Edge, open `http://localhost:3000/speak`, allow
microphone access when prompted, wear headphones (to avoid TTS echo), keep the
typed fallback visible as a comparison.

| Time | Say out loud | Expected result |
|---|---|---|
| 0:10 | "Rafiq ne 40 kurte diye, 18 rupaye ek ka." | Live transcription appears in the mic box; proposal card shows **40 kurte · ₹720**. |
| 0:25 | Tap **Create agreement** only after reading the card. | Agreement appears; nothing was saved before the tap. |
| 0:40 | "35 kurte de diye, 300 rupaye mile." | Two proposals: delivery 35 and payment ₹300. Confirm both. |
| 0:55 | "Usne 15 rupaye ek ka bola tha." | Rate claim is logged as a **claim**, original ₹18 rate is unchanged. |
| 1:10 | "Kitna bakaya hai?" | Spoken answer uses the real ledger balance (₹330 before settlement). |
| 1:25 | "Rafiq ka kitna bakaya hai?" | Named-contractor answer resolves to the same real balance. |
| 1:40 | "60 rupaye kaam ka kharcha." | Expense proposal of **₹60 work**; grocery wording stays out of True Earnings. |
| 1:55 | "Kal yaad dila do." | Reminder proposal due tomorrow; appears on `/more`. |

**Pass criteria:** transcription is live (not typed), each mutation stays a
proposal until confirmed, and every spoken answer matches the number shown in
the app. **Fail fallback:** if `SpeechRecognition` is unavailable or denied,
the typed box remains fully functional — record that as an environment
limitation, not a product failure.

Do not claim provider-verified payment: UPI QR generation and WhatsApp links
are hand-offs; only mutual acknowledgment creates a confirmed receipt.

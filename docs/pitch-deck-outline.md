# HISAARA — pitch deck outline (draft)

Ready-to-build slide structure. Sourced numbers come from `docs/pitch-research.md`.
Anything marked **NEEDS YOUR INPUT** is deliberately left blank — do not fill
it with guesses during the pitch.

## 1. Title
- HISAARA — "Every promise, remembered."
- One line: voice-first work + financial record for India's home-based piece-rate workers.
- **NEEDS YOUR INPUT:** team names, demo URL, contact.

## 2. Problem
- Piece-rate work is agreed verbally; deliveries and payments are remembered, not recorded.
- Disputes are "my note vs yours" — no shared timeline, no proof, no leverage.
- **74M home-based workers in India (44M women)** — WIEGO, headline figure; cite precisely, don't blend with older 37.4M estimate.
- ~45% of home-based workers are in garment/textile; ~45% of garment workers are sub-contracted piece-rate homeworkers (Chen & Sinha, WIEGO 2016).
- No public Ahmedabad/Gujarat headcount — use the SEWA/WIEGO Ahmedabad study as qualitative evidence only.

## 3. Why voice-first, why now
- Women's smartphone ownership ~35–44% vs men; rural women ~26% (GSMA, 2024/25).
- Controlled study: 0% task completion with text UI vs 72% with spoken-dialog UI among low-literacy users (Medhi et al., ~2011) — cite as general literacy-barrier evidence, **not** as a measurement of HISAARA's users.
- UPI at 131.14B transactions in FY24–25 (BCG) makes a digital money trail realistic — but outages happen, so a click is never proof of payment.

## 4. Solution (one screen per pillar)
- **Living Promise:** speak an order → confirmable proposal → share link → contractor acknowledges without installing the app.
- **Work Fingerprint:** append-only timeline of deliveries, payments, claims and corrections.
- **Hisaab Milao:** original record is never overwritten; conflicting rate/payment claims are diffed (₹120 / ₹100 in the demo).
- **True Earnings + Fair Rate:** work expenses only, effective ₹71.25/hr in the demo; estimate and target-rate modes.

## 5. Live demo / screenshots
- Use the exact 3-minute flow in `docs/demo-script.md`.
- Screenshot slots: Speak proposal → contractor share portal → Hisaab Milao → Insights.
- **NEEDS YOUR INPUT:** capture real screenshots from the running app before the deck is final.

## 6. Market
- Headline: 74M home-based workers (WIEGO). Wage context ~₹6,000/month, garment piece rates ~₹10/piece (qualitative, older sources — label as such).
- **NEEDS YOUR INPUT:** chosen beachhead geography and channel; don't present a TAM/SAM/SOM calculation without a defensible source.

## 7. Business model + GTM
- **NEEDS YOUR INPUT:** who pays (worker / contractor / NGO / platform), pricing, acquisition channel, pilots, partners.
- Honest framing available: "no direct competitor identified" in search (absence of finding, not proof of zero competition); adjacent gig platforms serve a different work model.

## 8. Dependencies & risks
| Dependency | Risk | Mitigation already built |
|---|---|---|
| Browser Web Speech API | Mic may be unavailable/unsupported | Typed fallback always visible; e2e uses it |
| UPI / bank rails | Outages and failed payments | App never treats a QR click as payment proof; mutual acknowledgment + receipts |
| WhatsApp | Channel/format changes, no Business API | Real `wa.me` prefilled links; paste-import handles export prefixes |
| SQLite local demo | Not yet multi-device sync | Single-worker demo sessions; share links cross the trust boundary |
- **NEEDS YOUR INPUT:** dependency-risk judgment for production deployment.

## 9. Validation / evidence
- 20 unit tests, 6 Playwright e2e tests (full mandatory demo across worker + contractor contexts), `tsc`/`eslint`/build green, Docker verified with no required env vars.
- **NEEDS YOUR INPUT:** any real user interviews, pilot results, or metrics — none exist yet, so don't imply traction.

## 10. Ask / close
- **NEEDS YOUR INPUT:** exactly what you're asking for (mentors, pilots, funding, distribution) and why now.

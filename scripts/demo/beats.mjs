// The single source of truth for the HISAARA demo film: narration, on-stage
// copy, and the UI actions that run under each line.
//
// `narration` is synthesised first (scripts/demo/synth.mjs) so the recorder
// knows exactly how long each line takes and can pace the UI to the voice,
// instead of guessing with fixed timeouts.
//
// Every factual claim below is verifiable: figures are sourced in
// docs/market-research-final.md, counts come from the repo itself, and the
// numbers on screen are produced by the real app during the recording.
//
// Total runtime is held under the hackathon's 3-minute cap; `npm run demo`
// fails the build if it drifts over.

/**
 * kind: "title" — full-bleed title card
 *       "stage" — phone + side panel
 * run:  drives the real app; runs underneath the narration line, and the
 *       beat will not cut until both the action and the line have finished.
 * hold: extra milliseconds to linger after the narration ends.
 * zoom: push in on the phone for this beat.
 */
export const beats = [
  {
    id: "title-open",
    kind: "title",
    eyebrow: "Team Caffeinating · Ahmedabad",
    title: "HISAARA",
    sub: "Every Promise, Remembered.",
    narration:
      "Seventy-four million Indians work from home, paid by the piece, on nothing but a spoken promise. No contract. No receipt. No proof.",
    hold: 600,
  },
  {
    id: "problem",
    kind: "stage",
    section: "The problem",
    headline: "A promise with no paper trail",
    body: "When the contractor misremembers the rate, or the payment, the worker has no record to point at. The loss is quiet, and it is hers.",
    stats: [
      { value: "74M", label: "home-based workers in India" },
      { value: "~90%", label: "of Indian workers are informal" },
    ],
    source: "WIEGO · ILO/IHD India Employment Report 2024",
    narration:
      "When the contractor misremembers the rate, she has nothing to point at. Hisaara fixes that with the only tool she already has. Her voice.",
    hold: 300,
    run: async (c) => {
      await c.go("/onboarding");
      await c.frame.getByLabel("Your name").fill("Sunita Devi");
    },
  },
  {
    id: "onboard",
    kind: "stage",
    section: "One sentence in",
    headline: "No login. No forms. No API keys.",
    body: "Type a name and you are in. Every browser gets its own isolated worker identity from a cookie — that is the whole signup flow.",
    narration:
      "No signup, no password, no setup. She types her name, and she is in.",
    hold: 0,
    run: async (c) => {
      await c.tap(c.frame.getByRole("button", { name: "Get started" }));
      await c.wait(1300);
      await c.go("/speak");
    },
  },
  {
    id: "speak-agreement",
    kind: "stage",
    section: "Living Promise",
    headline: "One sentence becomes an agreement",
    body: "“Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka.”",
    stats: [{ value: "₹720", label: "40 kurte × ₹18 — computed, not typed" }],
    narration:
      "One sentence. Rafiq bhai gave forty kurte, at eighteen rupees each. Hisaara handles Hindi, Hinglish, English and Gujarati, and does the arithmetic itself.",
    hold: 300,
    run: async (c) => {
      await c.speak("Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka.");
    },
  },
  {
    id: "no-llm",
    kind: "stage",
    section: "Under the hood",
    headline: "No LLM. On purpose.",
    body: "A deterministic, rule-based parser — auditable, instant, free to run, and incapable of inventing a number that lands in someone's ledger.",
    stats: [
      { value: "0", label: "AI providers · 0 API keys" },
      { value: "33/33", label: "unit tests green" },
    ],
    narration:
      "And there is no language model in this. The parser is deterministic, auditable, and incapable of hallucinating a number into someone's ledger.",
    hold: 250,
    zoom: { scale: 1.3, y: -110 },
  },
  {
    id: "confirm",
    kind: "stage",
    section: "Living Promise",
    headline: "Nothing is saved until she confirms",
    body: "Every voice command produces a proposal card first. The database is never written by a guess.",
    narration:
      "Nothing is written until she confirms. Every command becomes a proposal she can reject.",
    hold: 200,
    run: async (c) => {
      await c.confirm("Create agreement", "/api/agreements");
    },
  },
  {
    id: "fingerprint",
    kind: "stage",
    section: "Work Fingerprint",
    headline: "An append-only history",
    body: "Every delivery, payment, claim and correction lands on one timeline. Nothing is ever overwritten.",
    narration:
      "It is now a shared record, with an append-only Work Fingerprint. Every delivery, payment and claim lands on one timeline, and nothing on it is ever overwritten.",
    hold: 250,
    run: async (c) => {
      c.agreement = await c.firstAgreement();
      await c.go(`/work/${c.agreement.id}`);
      await c.scroll(320);
    },
  },
  {
    id: "contractor",
    kind: "stage",
    section: "The contractor side",
    headline: "The other side installs nothing",
    body: "Rafiq opens an unguessable link. No app, no account, no login — and he can acknowledge or dispute the same promise.",
    stats: [{ value: "0", label: "apps the contractor must install" }],
    narration:
      "Now the hard part of any two-sided product. Rafiq installs nothing. He opens a plain link, no app, no account, and acknowledges the same promise.",
    hold: 300,
    run: async (c) => {
      await c.go(`/share/${c.agreement.share_token}`);
      await c.tap(c.frame.getByRole("button", { name: "Acknowledge agreement" }));
      await c.wait(1100);
    },
  },
  {
    id: "delivery",
    kind: "stage",
    section: "Partial work, partial pay",
    headline: "One sentence, two proposals",
    body: "“35 kurte de diye, 300 rupaye mile.” — a delivery and a payment, extracted from a single utterance.",
    stats: [
      { value: "₹630", label: "earned" },
      { value: "₹330", label: "still outstanding" },
    ],
    narration:
      "Real work is partial. Thirty-five delivered, three hundred paid. One sentence, two proposals. Earned six hundred thirty, outstanding three hundred thirty.",
    hold: 300,
    run: async (c) => {
      await c.go("/speak");
      await c.speak("35 kurte de diye, 300 rupaye mile.");
      await c.confirm("Record delivery", "/deliveries");
      await c.confirm("Record as payment received", "/payments");
    },
  },
  {
    id: "drift",
    kind: "stage",
    section: "Promise Drift · Hisaab Milao",
    headline: "When the two sides disagree",
    body: "Rafiq says the rate was ₹15. He says he paid ₹400. Both claims are stored beside the original — never on top of it.",
    stats: [
      { value: "₹120", label: "Promise Drift — rate gap" },
      { value: "₹100", label: "Hisaab Milao — payment gap" },
    ],
    narration:
      "Then the disagreement. Rafiq says the rate was fifteen, and that he paid four hundred. Hisaara keeps both claims beside the original, never on top of it, and shows the gap.",
    hold: 350,
    run: async (c) => {
      await c.speak("Usne 15 rupaye ek ka bola tha.");
      await c.confirm("Log rate claim", "/rate-claims");
      await c.speak("400 rupaye mile.");
      await c.confirm("Log as a conflicting claim", "/payment-claims");
      await c.go("/disputes");
    },
  },
  {
    id: "settle",
    kind: "stage",
    section: "Getting paid",
    headline: "A real UPI QR and a real WhatsApp request",
    body: "Not a mock-up: a genuine wa.me link she taps Send on herself, and a scannable UPI QR.",
    stats: [{ value: "₹0", label: "outstanding — settled" }],
    narration:
      "She records the final three hundred thirty, and the balance clears. Then the part most demos fake. A real UPI QR, and a real pre-filled WhatsApp request.",
    hold: 300,
    run: async (c) => {
      await c.go("/speak");
      await c.speak("330 rupaye mile.");
      await c.confirm("Record as payment received", "/payments");
      await c.api("post", "/api/payment-config", { upiVpa: "sunita@upi" });
      await c.go(`/money/${c.agreement.id}`);
      await c.scroll(260);
    },
  },
  {
    id: "receipt",
    kind: "stage",
    section: "Digital receipts",
    headline: "Both sides hold the same receipt",
    body: "Rafiq confirms on his link. The receipt carries a verification QR so anyone can check it independently.",
    narration:
      "Rafiq confirms from his side, and both of them hold the same receipt, carrying a QR anyone can verify independently.",
    hold: 250,
    run: async (c) => {
      const settlement = await c.findPayment(33000);
      await c.go(`/share/${c.agreement.share_token}`);
      await c.tap(c.frame.getByRole("button", { name: "Confirm received" }).last());
      await c.wait(1200);
      await c.go(`/receipts/${settlement.receipt_token}`);
    },
  },
  {
    id: "insights",
    kind: "stage",
    section: "True Earnings",
    headline: "What the work actually pays",
    body: "Thread and travel are work costs. Groceries are not. Hisaara separates them and reports the real hourly rate.",
    stats: [{ value: "₹71.25", label: "true earnings per hour" }],
    narration:
      "And the question nobody can answer for her. What does this work actually pay? Thread and travel count. Groceries do not. Seventy-one rupees twenty-five an hour.",
    hold: 300,
    run: async (c) => {
      await c.go("/speak");
      await c.speak("60 rupaye kaam ka kharcha, 120 rupaye grocery aur aath ghante kaam.");
      await c.confirm("Save expense", "/api/expenses");
      await c.confirm("Save expense", "/api/expenses");
      await c.confirm("Save hours", "/api/work-sessions");
      await c.go("/insights");
    },
  },
  {
    id: "fairrate",
    kind: "stage",
    section: "Fair Rate Calculator",
    headline: "Now she can negotiate with a number",
    body: "Estimate a job before accepting it — or work backwards from the hourly pay she needs.",
    narration:
      "The Fair Rate Calculator runs both directions. Price a job before she accepts it, or work back from the pay she needs. A guess becomes a negotiating position.",
    hold: 300,
    run: async (c) => {
      await c.scroll(620);
      const inputs = c.frame.locator("input[type=number]");
      await inputs.nth(0).fill("40");
      await inputs.nth(1).fill("18");
      await inputs.nth(2).fill("60");
      await inputs.nth(3).fill("8");
      await c.tap(c.frame.getByRole("button", { name: "Calculate", exact: true }));
      await c.wait(800);
    },
  },
  {
    id: "assistant",
    kind: "stage",
    section: "Voice assistant",
    headline: "“Kitna bakaya hai?”",
    body: "The answer is read back out loud, computed from the real ledger — not a scripted reply.",
    narration:
      "She can also just ask. Kitna bakaya hai. The answer is spoken back, computed live from the real ledger.",
    hold: 250,
    run: async (c) => {
      await c.go("/speak");
      await c.speak("Kitna bakaya hai?");
    },
  },
  {
    id: "build",
    kind: "stage",
    section: "What we shipped",
    headline: "Built, tested, and reproducible",
    body: "One command — docker compose up — and everything you just watched runs on your machine with no keys and no config.",
    stats: [
      { value: "5,544", label: "lines of app code" },
      { value: "36", label: "API routes · 16 pages" },
      { value: "33", label: "unit tests, all green" },
      { value: "2", label: "browsers driven by the e2e test" },
    ],
    narration:
      "All of it is real, and all of it is checked. Fifty-five hundred lines, thirty-six API routes, thirty-three passing tests, and an end-to-end run that drives both sides through this exact script. One command. No keys. No config.",
    hold: 400,
    run: async (c) => {
      await c.go("/home");
      await c.scroll(0);
    },
  },
  {
    id: "title-close",
    kind: "title",
    eyebrow: "Wispr × Scaler Hackathon · Team Caffeinating",
    title: "HISAARA",
    sub: "Every Promise, Remembered.",
    narration: "Hisaara. Every promise, remembered.",
    hold: 1200,
  },
];

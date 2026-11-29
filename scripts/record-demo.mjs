// Records the HISAARA demo through the real UI, with captions and timing
// markers for the narration builder (scripts/build-narration.mjs).
// Requires a running app: HISAARA_DATA_DIR=./data/demo npx next dev -p 3201
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

const BASE = process.env.DEMO_BASE_URL ?? "http://localhost:3201";
const OUT_DIR = path.resolve("docs/.demo-video");
const SHOTS = path.resolve("submission/screenshots");
const RAW = path.join(OUT_DIR, "raw.webm");
const MARKERS = path.join(OUT_DIR, "markers.json");

await fs.rm(OUT_DIR, { recursive: true, force: true });
await fs.mkdir(OUT_DIR, { recursive: true });
await fs.mkdir(SHOTS, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  recordVideo: { dir: OUT_DIR, size: { width: 1920, height: 1080 } },
});
const page = await context.newPage();
const started = Date.now();
const markers = [];

async function caption(text, narration, pause = 7000) {
  await page.evaluate((t) => {
    let el = document.getElementById("demo-caption");
    if (!el) {
      el = document.createElement("div");
      el.id = "demo-caption";
      Object.assign(el.style, {
        position: "fixed", bottom: "42px", left: "12%", right: "12%", zIndex: "99999",
        background: "rgba(23,51,43,.95)", color: "#f8f5ee", padding: "18px 26px",
        borderRadius: "18px", font: "600 26px Inter, Arial, sans-serif",
        textAlign: "center", pointerEvents: "none", boxShadow: "0 10px 34px rgba(0,0,0,.3)",
      });
      document.body.appendChild(el);
    }
    el.textContent = t;
  }, text);
  markers.push({ atMs: Date.now() - started, narration });
  await page.waitForTimeout(pause);
}

async function title(lines, pause) {
  await page.evaluate((ls) => {
    const el = document.createElement("div");
    el.id = "demo-title";
    Object.assign(el.style, {
      position: "fixed", inset: "0", zIndex: "100000", display: "flex",
      flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "18px",
      background: "linear-gradient(135deg,#17332b,#245746)", color: "#f8f5ee",
      fontFamily: "Georgia,serif", transition: "opacity .6s ease",
    });
    ls.forEach((line, i) => {
      const p = document.createElement("div");
      p.textContent = line;
      p.style.fontSize = i === 0 ? "86px" : "34px";
      p.style.color = i === 0 ? "#d8b85c" : "#f8f5ee";
      el.appendChild(p);
    });
    document.body.appendChild(el);
    requestAnimationFrame(() => { el.style.opacity = "1"; });
  }, lines);
  await caption(lines.join(" — "), lines.join(" "), pause);
  await page.evaluate(() => document.getElementById("demo-title")?.remove());
}

async function shot(name) {
  await page.screenshot({ path: path.join(SHOTS, `final-${name}.png`) });
}

async function go(pathname, pause = 700) {
  await page.goto(`${BASE}${pathname}`);
  await page.waitForLoadState("domcontentloaded");
  await page.waitForTimeout(pause);
}

async function speak(text) {
  const box = page.getByPlaceholder("Or type here…");
  await box.fill(text);
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/api/voice/parse") && r.ok()),
    page.getByRole("button", { name: "Send" }).click(),
  ]);
}

async function confirm(buttonName, suffix) {
  await page.mouse.move(960, 540, { steps: 12 });
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith(suffix) && r.ok()),
    page.getByRole("button", { name: buttonName }).first().click(),
  ]);
}

// Intro
await go("/onboarding");
await title(["HISAARA", "Every Promise, Remembered.", "Caffeinating · Ahmedabad, Gujarat"], 8000);

// Worker + first promise
await page.getByLabel("Your name").fill("Sunita Devi");
await page.getByRole("button", { name: "Get started" }).click();
await page.waitForURL(/\/home$/);
await go("/speak");
await caption("Sunita · home-based piece-rate worker", "I am Sunita, a home-based piece-rate worker in Ahmedabad.", 6000);
await speak("Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka.");
await caption("40 kurte × ₹18 = ₹720 proposal", "I speak one sentence: forty kurte at eighteen rupees each.", 7000);
await shot("speak");
await caption("Nothing is saved until I confirm", "Hisaara makes a proposal — seven hundred twenty rupees. Nothing is saved until I confirm.", 7000);
await confirm("Create agreement", "/api/agreements");
await caption("Living Promise created", "I tap Create agreement. The Living Promise is now a shared record.", 5000);

const { agreements } = await (await page.request.get(`${BASE}/api/agreements`)).json();
const agreement = agreements[0];

// Fingerprint + contractor acknowledgment
await go(`/work/${agreement.id}`);
await caption("Work Fingerprint · append-only timeline", "The Work Fingerprint keeps every delivery, payment and claim in one timeline.", 6000);
await shot("work");
await go(`/share/${agreement.share_token}`);
await caption("Rafiq opens a plain link — no app, no login", "Rafiq opens a plain link, with no app and no login, and acknowledges the same promise.", 7000);
await page.getByRole("button", { name: "Acknowledge agreement" }).click();
await caption("Acknowledged by the contractor", "Acknowledged. That lands in my notification center.", 5000);
await go("/notifications");
await caption("Notification center", "The acknowledgment appears in my notification center.", 5000);

// Delivery + partial payment
await go("/speak");
await speak("35 kurte de diye, 300 rupaye mile.");
await caption("Two proposals: 35 delivered · ₹300 received", "Thirty-five delivered, three hundred received — two proposals from one voice note.", 7000);
await confirm("Record delivery", "/deliveries");
await confirm("Record as payment received", "/payments");
await caption("₹630 earned · ₹330 outstanding · 5 left", "I confirm both. Earned six hundred thirty, outstanding three hundred thirty, five pieces left.", 5000);

// Promise Drift + Hisaab Milao
await speak("Usne 15 rupaye ek ka bola tha.");
await confirm("Log rate claim", "/rate-claims");
await speak("400 rupaye mile.");
await confirm("Log as a conflicting claim", "/payment-claims");
await caption("Claims logged: ₹15 rate · ₹400 payment", "Rafiq says the rate was fifteen, and claims four hundred was paid.", 7000);
await go("/disputes");
await caption("Promise Drift ₹120 · Hisaab Milao ₹100", "Promise Drift shows a one hundred twenty rupee rate gap. Hisaab Milao shows a one hundred rupee payment gap.", 8000);
await shot("disputes");
await caption("Originals are never overwritten", "The original record is never overwritten — both claims are kept and diffed.", 6000);

// Settlement + real hand-offs + receipt
await go("/speak");
await speak("330 rupaye mile.");
await confirm("Record as payment received", "/payments");
await caption("Settled · outstanding ₹0", "The balance is settled. Outstanding is now zero.", 6000);
await page.request.post(`${BASE}/api/payment-config`, { data: { upiVpa: "sunita@upi" } });
await go(`/money/${agreement.id}`);
await caption("UPI QR + real prefilled WhatsApp request", "Here is a UPI QR and a real prefilled WhatsApp payment request — not a simulation.", 8000);
await shot("money");
const { payments } = await (await page.request.get(`${BASE}/api/agreements/${agreement.id}`)).json();
const settlement = payments.find((p) => p.amount_paise === 33000);
await go(`/share/${agreement.share_token}`);
await page.getByRole("button", { name: "Confirm received" }).last().click();
await caption("Both sides confirm the same receipt", "Rafiq confirms receipt on the shared link. Both sides now hold the same receipt.", 7000);
await go(`/receipts/${settlement.receipt_token}`);
await caption("Receipt verification QR · ₹330", "The receipt carries a verification QR, so the record can be checked independently.", 6000);

// True Earnings + Fair Rate
await go("/speak");
await speak("60 rupaye kaam ka kharcha, 120 rupaye grocery aur aath ghante kaam.");
await confirm("Save expense", "/api/expenses");
await confirm("Save expense", "/api/expenses");
await confirm("Save hours", "/api/work-sessions");
await go("/insights");
await caption("True Earnings · ₹71.25/hour", "True Earnings counts only work costs: seventy-one rupees twenty-five paise an hour. Groceries are excluded.", 7000);
await shot("insights");
const inputs = page.locator("input[type=number]");
await inputs.nth(0).fill("40");
await inputs.nth(1).fill("18");
await inputs.nth(2).fill("60");
await inputs.nth(3).fill("8");
await page.getByRole("button", { name: "Calculate", exact: true }).click();
await caption("Fair Rate Calculator · estimate and target modes", "The Fair Rate Calculator estimates this job, and can work backwards from a target hourly pay.", 8000);

// Spoken queries + reminders + goals
await go("/speak");
await speak("Kitna bakaya hai?");
await caption("Spoken answers come from the real ledger", "Kitna bakaya hai? Spoken answers come from the actual ledger, not a canned script.", 7000);
await shot("speak-query");
await speak("Kal yaad dila do.");
await confirm("Save reminder", "/reminders");
await speak("save 2000 for phone");
await confirm("Create goal", "/api/savings/goals");
await caption("Reminders and savings are voice proposals too", "Reminders and savings goals are voice proposals too — confirmed before they are saved.", 7000);

// Close
await go("/home", 400);
await title(["HISAARA", "Every promise, remembered."], 7000);

const video = page.video();
await page.close();
await context.close();
await browser.close();
await fs.copyFile(await video.path(), RAW);
await fs.writeFile(MARKERS, JSON.stringify(markers, null, 2));
console.log(`raw=${RAW} markers=${markers.length} elapsedMs=${Date.now() - started}`);

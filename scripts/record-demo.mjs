// Records the mandatory demo through the real UI with burned-in captions.
// Requires a running app: HISAARA_DATA_DIR=./data/demo npx next dev -p 3201
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";

const BASE = process.env.DEMO_BASE_URL ?? "http://localhost:3201";
const OUT = path.resolve("docs/HISAARA-demo.webm");
const TMP = path.resolve("docs/.demo-video");

await fs.rm(TMP, { recursive: true, force: true });
await fs.mkdir(TMP, { recursive: true });

const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1280, height: 720 },
  recordVideo: { dir: TMP, size: { width: 1280, height: 720 } },
});
const page = await context.newPage();

async function ensureCaption() {
  await page.evaluate(() => {
    if (document.getElementById("demo-caption")) return;
    const el = document.createElement("div");
    el.id = "demo-caption";
    Object.assign(el.style, {
      position: "fixed", bottom: "22px", left: "10%", right: "10%", zIndex: "99999",
      background: "rgba(23,51,43,.94)", color: "#f8f5ee", padding: "14px 20px",
      borderRadius: "16px", font: "600 18px Inter, Arial, sans-serif",
      textAlign: "center", pointerEvents: "none", boxShadow: "0 8px 30px rgba(0,0,0,.25)",
    });
    document.body.appendChild(el);
  });
}

async function caption(text, pause = 850) {
  await ensureCaption();
  await page.evaluate((t) => { document.getElementById("demo-caption").textContent = t; }, text);
  await page.waitForTimeout(pause * 2);
}

async function speak(text) {
  await page.getByPlaceholder("Or type here…").fill(text);
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith("/api/voice/parse") && r.ok()),
    page.getByRole("button", { name: "Send" }).click(),
  ]);
}

async function confirm(buttonName, pathSuffix) {
  await Promise.all([
    page.waitForResponse((r) => r.request().method() === "POST" && r.url().endsWith(pathSuffix) && r.ok()),
    page.getByRole("button", { name: buttonName }).first().click(),
  ]);
}

async function go(pathname) {
  await page.goto(`${BASE}${pathname}`);
  await page.waitForLoadState("domcontentloaded");
  await ensureCaption();
}

await go("/onboarding");
await caption("Namaste — I'm Sunita, a home-based piece-rate worker.", 1200);
await page.getByLabel("Your name").fill("Sunita Devi");
await page.getByRole("button", { name: "Get started" }).click();
await page.waitForURL(/\/home$/);
await caption("Every promise, remembered.", 700);

await go("/speak");
await caption("One voice sentence: 40 kurte at ₹18 each.");
await speak("Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka.");
await caption("₹720 proposal — nothing is saved until I confirm.", 1000);
await confirm("Create agreement", "/api/agreements");
await caption("Living Promise created and shareable.", 700);

const { agreements } = await (await page.request.get(`${BASE}/api/agreements`)).json();
const agreement = agreements[0];
await go(`/work/${agreement.id}`);
await caption("Work Fingerprint keeps every event.", 800);
await go(`/share/${agreement.share_token}`);
await caption("Rafiq opens a plain link — no app, no login.", 900);
await page.getByRole("button", { name: "Acknowledge agreement" }).click();
await caption("Acknowledged by the other side.", 700);

await go("/speak");
await caption("35 delivered, ₹300 received.", 700);
await speak("35 kurte de diye, 300 rupaye mile.");
await confirm("Record delivery", "/deliveries");
await confirm("Record as payment received", "/payments");
await caption("₹630 earned · ₹330 outstanding · 5 pieces left.", 1400);

await speak("Usne 15 rupaye ek ka bola tha.");
await confirm("Log rate claim", "/rate-claims");
await speak("400 rupaye mile.");
await confirm("Log as a conflicting claim", "/payment-claims");
await go("/disputes");
await caption("Promise Drift: ₹120 rate gap. Hisaab Milao: ₹100 payment gap.", 1700);

await go("/speak");
await speak("330 rupaye mile.");
await confirm("Record as payment received", "/payments");
await caption("Settled — outstanding ₹0.", 900);

await go(`/share/${agreement.share_token}`);
await page.getByRole("button", { name: "Confirm received" }).last().click();
await caption("Both sides confirm the same receipt.", 700);
const { payments } = await (await page.request.get(`${BASE}/api/agreements/${agreement.id}`)).json();
const settlement = payments.find((p) => p.amount_paise === 33000);
await go(`/receipts/${settlement.receipt_token}`);
await caption("Digital receipt with verification QR — ₹330.", 1200);

await go("/speak");
await caption("₹60 work expense + 8 hours.", 700);
await speak("60 rupaye kaam ka kharcha, 120 rupaye grocery aur aath ghante kaam.");
await confirm("Save expense", "/api/expenses");
await confirm("Save expense", "/api/expenses");
await confirm("Save hours", "/api/work-sessions");
await go("/insights");
await caption("True earnings: ₹71.25/hour — groceries don't count.", 1700);

await go("/home");
await caption("HISAARA — every promise, remembered.", 1300);

const video = page.video();
await page.close();
await context.close();
await browser.close();
await fs.copyFile(await video.path(), OUT);
console.log(`video=${OUT}`);

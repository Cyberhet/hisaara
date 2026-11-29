// Quick visual smoke test of the stage: renders a title card and a populated
// stage beat to PNG so the layout can be eyeballed without a full 3-minute
// recording run.
import { chromium } from "@playwright/test";
import path from "node:path";
import { beats } from "./beats.mjs";
import { stageHtml } from "./stage.mjs";

const BASE = process.env.DEMO_BASE_URL ?? "http://localhost:3301";
const OUT = path.resolve("docs/.demo-video");

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
const html = await stageHtml(BASE);
await page.route(`${BASE}/__stage`, (r) =>
  r.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }));
await page.goto(`${BASE}/__stage`);
await page.waitForFunction(() => document.fonts.status === "loaded");
await page.waitForTimeout(1200);

const title = beats[0];
await page.evaluate((t) => window.__stage.title(t), title);
await page.waitForTimeout(1800);
await page.screenshot({ path: path.join(OUT, "check-title.png") });

await page.evaluate(() => { window.__stage.hideTitle(); window.__stage.brand(true); });
const b = beats.find((x) => x.id === "drift");
await page.evaluate((x) => window.__stage.setBeat(x), {
  section: b.section, headline: b.headline, body: b.body, stats: b.stats, source: b.source,
});
const frame = page.frame({ name: "app" });
await frame.goto(`${BASE}/onboarding`, { waitUntil: "domcontentloaded" });
await page.evaluate((t) => window.__stage.caption(t), b.narration);
await page.evaluate(() => window.__stage.progress(0.55));
await page.waitForTimeout(1800);
await page.screenshot({ path: path.join(OUT, "check-beat.png") });

await browser.close();
console.log("wrote check-title.png and check-beat.png");

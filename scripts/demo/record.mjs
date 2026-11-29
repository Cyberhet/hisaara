// Films the demo: drives the real app inside the phone frame on the branded
// stage, pacing every beat to the already-measured narration timing so the
// voice and the UI stay locked together.
//
// Requires: a running app, and scripts/demo/synth.mjs already run.
//   HISAARA_DATA_DIR=./data/video npx next dev -p 3301
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";
import { beats } from "./beats.mjs";
import { stageHtml } from "./stage.mjs";

const BASE = process.env.DEMO_BASE_URL ?? "http://localhost:3301";
const OUT = path.resolve("docs/.demo-video");
const SHOTS = path.resolve("submission/screenshots");
const RAW = path.join(OUT, "raw.webm");

const vo = JSON.parse(await fs.readFile(path.join(OUT, "narration.json"), "utf8"));
const voById = new Map(vo.lines.map((l) => [l.id, l]));

await fs.mkdir(OUT, { recursive: true });
await fs.mkdir(SHOTS, { recursive: true });
await fs.rm(path.join(OUT, "frames"), { recursive: true, force: true });

const browser = await chromium.launch({ args: ["--force-prefers-reduced-motion=0"] });
const context = await browser.newContext({
  viewport: { width: 1920, height: 1080 },
  recordVideo: { dir: path.join(OUT, "frames"), size: { width: 1920, height: 1080 } },
  deviceScaleFactor: 1,
  reducedMotion: "no-preference",
});
const page = await context.newPage();

// Serve the stage same-origin so the app's SameSite=Lax session cookie is
// still sent for the iframe's requests.
const html = await stageHtml(BASE);
await page.route(`${BASE}/__stage`, (route) =>
  route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: html }),
);
await page.goto(`${BASE}/__stage`);
await page.waitForFunction(() => document.fonts.status === "loaded");
await page.waitForTimeout(900);

const started = Date.now();
const markers = [];
const warnings = [];
const at = () => Date.now() - started;

// ---------------------------------------------------------------- stage API
const stage = (fn, arg) => page.evaluate(fn, arg);

const ctx = {
  agreement: null,
  get frame() {
    const f = page.frame({ name: "app" });
    if (!f) throw new Error("app iframe not attached");
    return f;
  },
  wait: (ms) => page.waitForTimeout(ms),

  async go(pathname) {
    await this.frame.goto(`${BASE}${pathname}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(650);
  },

  async scroll(y) {
    await this.frame.evaluate((top) => window.scrollTo({ top, behavior: "smooth" }), y);
    await page.waitForTimeout(750);
  },

  // Click, with a visible tap ripple on the stage at the real hit point.
  async tap(locator) {
    const box = await locator.boundingBox();
    if (box) {
      await stage(
        ([x, y]) => window.__stage.ripple(x, y),
        [box.x + box.width / 2, box.y + box.height / 2],
      );
      await page.waitForTimeout(170);
    }
    await locator.click();
  },

  async speak(text) {
    const box = this.frame.getByPlaceholder("Or type here…");
    await box.click();
    await box.fill("");
    await box.type(text, { delay: 26 });        // typed, so it reads as input
    await page.waitForTimeout(260);
    await Promise.all([
      page.waitForResponse(
        (r) => r.request().method() === "POST" && r.url().endsWith("/api/voice/parse") && r.ok(),
      ),
      this.tap(this.frame.getByRole("button", { name: "Send" })),
    ]);
    await page.waitForTimeout(550);
  },

  async confirm(buttonName, suffix) {
    await Promise.all([
      page.waitForResponse(
        (r) => r.request().method() === "POST" && r.url().endsWith(suffix) && r.ok(),
      ),
      this.tap(this.frame.getByRole("button", { name: buttonName }).first()),
    ]);
    await page.waitForTimeout(650);
  },

  api: (method, pathname, data) =>
    context.request[method](`${BASE}${pathname}`, data ? { data } : undefined),

  async firstAgreement() {
    const { agreements } = await (await context.request.get(`${BASE}/api/agreements`)).json();
    return agreements[0];
  },

  async findPayment(paise) {
    const res = await context.request.get(`${BASE}/api/agreements/${this.agreement.id}`);
    const { payments } = await res.json();
    return payments.find((p) => p.amount_paise === paise);
  },
};

// ------------------------------------------------------------------ filming
for (let i = 0; i < beats.length; i++) {
  const beat = beats[i];
  const line = voById.get(beat.id);
  if (!line) throw new Error(`no narration synthesised for beat "${beat.id}"`);

  if (beat.kind === "title") {
    await stage((t) => window.__stage.title(t), {
      eyebrow: beat.eyebrow, title: beat.title, sub: beat.sub,
    });
    await stage(() => window.__stage.brand(false));
    await page.waitForTimeout(300);
  } else {
    await stage(() => window.__stage.hideTitle());
    await stage(() => window.__stage.brand(true));
    await stage((z) => window.__stage.zoom(z), beat.zoom ?? null);
    await stage((b) => window.__stage.setBeat(b), {
      section: beat.section, headline: beat.headline,
      body: beat.body, stats: beat.stats ?? [], source: beat.source,
    });
    await page.waitForTimeout(160);
  }

  // The narration starts with the beat and the UI work happens underneath it,
  // so there is never a silent stretch while the app is being driven.
  const voStart = at();
  markers.push({ id: beat.id, atMs: voStart, ms: line.ms, text: line.text });
  await stage(
    ([t, centered]) => window.__stage.caption(t, centered),
    [line.text, beat.kind === "title"],
  );
  await stage((f) => window.__stage.progress(f), (i + 1) / beats.length);

  if (beat.run) await beat.run(ctx);
  await stage(() => window.__stage.revealStats());

  // Hold until the line has finished speaking (plus its tail), so the cut
  // never lands mid-sentence.
  const elapsed = at() - voStart;
  const need = line.ms + (beat.hold ?? 300);
  if (elapsed > line.ms) {
    warnings.push(
      `${beat.id}: UI took ${(elapsed / 1000).toFixed(1)}s, longer than its ${(line.ms / 1000).toFixed(1)}s line`,
    );
  }
  if (need > elapsed) await page.waitForTimeout(need - elapsed);
  await stage(() => window.__stage.caption(null));
  await page.waitForTimeout(80);

  console.log(`  ${String(i).padStart(2)}  ${(voStart / 1000).toFixed(1)}s  ${beat.id}`);
}

const wallMs = at();
const video = page.video();
await page.close();
await context.close();
await browser.close();

await fs.copyFile(await video.path(), RAW);
await fs.writeFile(
  path.join(OUT, "markers.json"),
  JSON.stringify({ wallMs, markers }, null, 2),
);

console.log(`\nraw=${RAW} beats=${markers.length} wall=${(wallMs / 1000).toFixed(1)}s`);
if (warnings.length) console.log(`warnings:\n  - ${warnings.join("\n  - ")}`);

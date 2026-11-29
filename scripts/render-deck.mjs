// Renders submission/deck.html to PDF and verifies constraints.
import { chromium } from "@playwright/test";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SRC = path.resolve("submission/deck.html");
const OUT = path.resolve("submission/HISAARA-pitch-deck.pdf");
const html = await fs.readFile(SRC, "utf8");
if (/NEEDS YOUR INPUT|\{\{/.test(html)) throw new Error("deck still has placeholders");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(pathToFileURL(SRC).href);
await page.waitForLoadState("networkidle");
const info = await page.evaluate(() => ({
  slides: document.querySelectorAll("section.s").length,
  overflow: [...document.querySelectorAll("section.s")].some((s) => s.scrollHeight > s.clientHeight || s.scrollWidth > s.clientWidth),
  missingImages: [...document.images].filter((i) => !i.complete || i.naturalWidth === 0).map((i) => i.getAttribute("src")),
  textLength: document.body.innerText.length,
}));
if (info.slides < 14 || info.slides > 30) throw new Error(`slide count ${info.slides} outside 14–30`);
if (info.overflow) throw new Error("a slide overflows its 1280x720 page");
if (info.missingImages.length) throw new Error(`missing screenshots: ${info.missingImages.join(", ")}`);
if (info.textLength < 3000) throw new Error("selectable text looks too short");

await page.pdf({ path: OUT, printBackground: true, preferCSSPageSize: true });
await browser.close();
const bytes = await fs.readFile(OUT);
const count = bytes.toString("latin1").match(/\/Count\s+(\d+)/)?.[1] ?? "?";
console.log(`pdf=${OUT} slides=${info.slides} pdfCount=${count} size=${bytes.length} textChars=${info.textLength}`);
if (bytes.length > 10 * 1024 * 1024) throw new Error("PDF exceeds 10 MB");

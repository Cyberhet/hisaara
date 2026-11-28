import { test, expect, type Page } from "@playwright/test";

/**
 * End-to-end reproduction of the mandatory hackathon demo script, driven
 * entirely through the real UI (typed fallback instead of a microphone,
 * since headless Chromium has none) plus the public contractor share link
 * in a separate, cookie-isolated browser context. Every number asserted
 * here matches the spec exactly.
 *
 * Every mutating click is paired with `waitForResponse` for the exact POST
 * it triggers. The confirm handlers are fire-and-forget from the DOM click
 * event's point of view (the click returns long before the awaited fetch
 * inside it resolves), so firing a second click immediately afterwards —
 * without anything that depends on the first one finishing — races the
 * in-flight request. `Promise.all([waitForResponse, click])` makes the test
 * deterministic without depending on arbitrary sleep timing.
 */

async function speak(page: Page, text: string) {
  const input = page.getByPlaceholder("Or type here…");
  await input.fill(text);
  // Wait for the parse round-trip (and its render) to finish before
  // returning — a real user doesn't tap a confirm button until they see
  // the proposal appear, and skipping this wait races the next action
  // against a DOM snapshot that doesn't have the new proposal card yet.
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/voice/parse") && res.ok()),
    page.getByRole("button", { name: "Send" }).click(),
  ]);
}

async function confirmAndWaitForPost(page: Page, buttonName: string, pathSuffix: string) {
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith(pathSuffix) && res.ok()),
    page.getByRole("button", { name: buttonName }).first().click(),
  ]);
}

test("mandatory demo script end to end", async ({ page, browser }) => {
  // 1. Onboarding
  await page.goto("/onboarding");
  await page.getByLabel("Your name").fill("Sunita Devi");
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page).toHaveURL(/\/home$/);

  // 2. "Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka." -> ₹720 agreement
  await page.goto("/speak");
  await speak(page, "Rafiq bhai ne 40 kurte diye, 18 rupaye ek ka.");
  await expect(page.getByText("Rafiq bhai", { exact: false }).first()).toBeVisible();
  await expect(page.getByText("₹720", { exact: false }).first()).toBeVisible();
  await confirmAndWaitForPost(page, "Create agreement", "/api/agreements");
  await expect(page.getByText("Saved —", { exact: false })).toBeVisible();

  const { agreements } = await (await page.request.get("/api/agreements")).json();
  expect(agreements).toHaveLength(1);
  const agreementId = agreements[0].id;
  const shareToken = agreements[0].share_token;
  expect(agreements[0].total_value_paise).toBe(72000);

  // 3. Contractor opens a SEPARATE browser context and acknowledges.
  const contractorContext = await browser.newContext();
  const contractorPage = await contractorContext.newPage();
  await contractorPage.goto(`/share/${shareToken}`);
  await expect(contractorPage.getByText("Sunita Devi", { exact: false })).toBeVisible();
  await contractorPage.getByRole("button", { name: "Acknowledge agreement" }).click();
  await expect(contractorPage.getByText("You acknowledged this agreement.")).toBeVisible();
  await contractorContext.close();

  // Worker gets a notification about the acknowledgment.
  const { notifications } = await (await page.request.get("/api/notifications")).json();
  expect(notifications.some((n: { type: string }) => n.type === "acknowledgment")).toBe(true);

  // 4. "35 kurte de diye, 300 rupaye mile." -> delivery + payment
  await speak(page, "35 kurte de diye, 300 rupaye mile.");
  await confirmAndWaitForPost(page, "Record delivery", "/deliveries");
  await confirmAndWaitForPost(page, "Record as payment received", "/payments");

  let ledger = (await (await page.request.get(`/api/agreements/${agreementId}`)).json()).ledger;
  expect(ledger.earnedPaise).toBe(63000); // ₹630
  expect(ledger.totalPaidPaise).toBe(30000); // ₹300
  expect(ledger.outstandingPaise).toBe(33000); // ₹330
  expect(ledger.remainingQuantity).toBe(5);

  // 5. Conflicting rate of ₹15 -> ₹120 potential full-order discrepancy
  await speak(page, "Usne 15 rupaye ek ka bola tha.");
  await confirmAndWaitForPost(page, "Log rate claim", "/rate-claims");

  // 6. Conflicting payment claim of ₹400 -> ₹100 discrepancy
  await speak(page, "400 rupaye mile.");
  await confirmAndWaitForPost(page, "Log as a conflicting claim", "/payment-claims");

  await page.goto("/disputes");
  await expect(page.getByText("₹120", { exact: false })).toBeVisible();
  await expect(page.getByText("₹100", { exact: false })).toBeVisible();

  // Original agreement record must be untouched by the conflicting claims.
  const unchanged = (await (await page.request.get(`/api/agreements/${agreementId}`)).json()).agreement;
  expect(unchanged.unit_rate_paise).toBe(1800);

  // 7. Settlement of ₹330 -> outstanding becomes ₹0
  await page.goto("/speak");
  await speak(page, "330 rupaye mile.");
  await confirmAndWaitForPost(page, "Record as payment received", "/payments");

  ledger = (await (await page.request.get(`/api/agreements/${agreementId}`)).json()).ledger;
  expect(ledger.totalPaidPaise).toBe(63000);
  expect(ledger.outstandingPaise).toBe(0);

  // Independently acknowledge the settlement from the contractor's side.
  const { payments } = await (await page.request.get(`/api/agreements/${agreementId}`)).json();
  const settlement = payments.find((p: { amount_paise: number }) => p.amount_paise === 33000);
  const verifyContext = await browser.newContext();
  const verifyPage = await verifyContext.newPage();
  await verifyPage.goto(`/share/${shareToken}`);
  // Two payments are now unacknowledged (₹300 and ₹330); settlement is the
  // most recently recorded, so it's the last row in chronological order.
  await verifyPage.getByRole("button", { name: "Confirm received" }).last().click();
  await expect(verifyPage.getByText("Payment confirmed.")).toBeVisible();
  expect(settlement.receipt_token).toBeTruthy();
  await verifyPage.goto(`/receipts/${settlement.receipt_token}`);
  await expect(verifyPage.getByText("₹330", { exact: false })).toBeVisible();
  await verifyContext.close();

  // 8. Expenses + work hours via voice -> ₹71.25 effective hourly
  await page.goto("/speak");
  await speak(page, "60 rupaye kaam ka kharcha, 120 rupaye grocery aur aath ghante kaam.");
  await confirmAndWaitForPost(page, "Save expense", "/api/expenses");
  await confirmAndWaitForPost(page, "Save expense", "/api/expenses");
  await confirmAndWaitForPost(page, "Save hours", "/api/work-sessions");

  await page.goto("/insights");
  await expect(page.getByText("₹71.25", { exact: false })).toBeVisible();
});

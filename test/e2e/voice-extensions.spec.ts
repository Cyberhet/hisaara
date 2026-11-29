import { test, expect, type Page } from "@playwright/test";

async function onboard(page: Page) {
  await page.goto("/onboarding");
  await page.getByLabel("Your name").fill("Sunita Devi");
  await page.getByRole("button", { name: "Get started" }).click();
  await expect(page).toHaveURL(/\/home$/);
}

async function speak(page: Page, text: string) {
  const input = page.getByPlaceholder("Or type here…");
  await input.fill(text);
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/voice/parse") && res.ok()),
    page.getByRole("button", { name: "Send" }).click(),
  ]);
}

test("spoken clarification completes an incomplete order", async ({ page }) => {
  await onboard(page);
  await page.goto("/speak");
  await speak(page, "Rafiq ne 40 kurte diye");
  await expect(page.getByText("What's the rate per kurte for Rafiq?")).toBeVisible();

  // The answer to a clarification is captured locally, not re-parsed.
  await page.getByPlaceholder("Or type here…").fill("18 rupaye");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("₹720", { exact: false }).first()).toBeVisible();
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/agreements") && res.ok()),
    page.getByRole("button", { name: "Create agreement" }).click(),
  ]);

  const { agreements } = await (await page.request.get("/api/agreements")).json();
  expect(agreements).toHaveLength(1);
  expect(agreements[0]).toMatchObject({ item: "kurte", quantity: 40, unit_rate_paise: 1800, total_value_paise: 72000 });
});

test("pasted WhatsApp messages become confirmable proposals", async ({ page }) => {
  await onboard(page);
  await page.goto("/speak");
  await page.getByText("Paste a WhatsApp message").click();
  await page.getByLabel("WhatsApp message").fill("[29/11, 5:12 PM] Rafiq: Rafiq ne 40 kurte diye 18 rupaye ek ka");
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/voice/parse") && res.ok()),
    page.getByRole("button", { name: "Import" }).click(),
  ]);
  await expect(page.getByText("₹720", { exact: false }).first()).toBeVisible();
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/api/agreements") && res.ok()),
    page.getByRole("button", { name: "Create agreement" }).click(),
  ]);
  const { agreements } = await (await page.request.get("/api/agreements")).json();
  expect(agreements).toHaveLength(1);
  expect(agreements[0].contractor?.name ?? agreements[0].contractor_name).toBeTruthy();
});

test("self-correction preserves the original and named queries resolve", async ({ page }) => {
  await onboard(page);
  const created = await page.request.post("/api/agreements", {
    data: { contractorName: "Rafiq", item: "kurte", quantity: 40, unitRatePaise: 1800 },
  });
  expect(created.ok()).toBeTruthy();
  const { agreement } = await created.json();

  await page.goto("/speak");
  await speak(page, "Usne 15 rupaye ek ka galat bola tha");
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/self-correct") && res.ok()),
    page.getByRole("button", { name: "Apply correction" }).click(),
  ]);

  const detail = await (await page.request.get(`/api/agreements/${agreement.id}`)).json();
  expect(detail.agreement.unit_rate_paise).toBe(1500);
  expect(detail.timeline.some((e: { type: string }) => e.type === "correction_applied")).toBe(true);
  expect(
    detail.timeline.some(
      (e: { type: string; payload_json: string }) => e.type === "correction_suggested" && e.payload_json.includes("1800")
    )
  ).toBe(true);

  // Create earned value so the named contractor query has a real balance.
  await page.request.post(`/api/agreements/${agreement.id}/deliveries`, {
    data: { quantity: 40, idempotencyKey: crypto.randomUUID() },
  });
  await speak(page, "Rafiq ka kitna bakaya hai?");
  await expect(page.getByText(/Rafiq owes you ₹/)).toBeVisible();
});

test("contractor rollup and delivery deadlines work from /work", async ({ page }) => {
  await onboard(page);
  const created = await page.request.post("/api/agreements", {
    data: { contractorName: "Rafiq", item: "kurte", quantity: 40, unitRatePaise: 1800 },
  });
  const { agreement } = await created.json();
  await page.request.post("/api/agreements", {
    data: { contractorName: "Sameer", item: "saree", quantity: 20, unitRatePaise: 5000 },
  });

  await page.goto("/work");
  await expect(page.getByText("By contractor")).toBeVisible();
  await expect(page.getByText(/₹720 total/)).toBeVisible();
  await expect(page.getByText(/₹1,000 total/)).toBeVisible();

  const due = "2026-12-31";
  await page.getByLabel("Agreement for deadline").selectOption(agreement.id);
  await page.getByLabel("Deadline date").fill(due);
  await Promise.all([
    page.waitForResponse((res) => res.request().method() === "POST" && res.url().endsWith("/deadline") && res.ok()),
    page.getByRole("button", { name: "Set deadline" }).click(),
  ]);
  await expect(page.getByText(`Due ${due}`)).toBeVisible();

  await page.goto("/more");
  await expect(page.getByText(/Deliver 40 kurte to Rafiq/)).toBeVisible();
});

test("voice-created reminders and duplicate-payment warnings work through the API", async ({ page }) => {
  await onboard(page);
  const parsed = await page.request.post("/api/voice/parse", {
    data: { transcript: "Rafiq ko payment ka reminder laga do aaj" },
  });
  const { results } = await parsed.json();
  expect(results[0]).toMatchObject({ intent: { type: "reminder", dueInDays: 0 } });

  const createdReminder = await page.request.post("/api/reminders", {
    data: { message: results[0].intent.message, dueAt: new Date().toISOString() },
  });
  expect(createdReminder.ok()).toBeTruthy();
  const { reminder } = await createdReminder.json();

  await page.goto("/more");
  await expect(page.getByText(reminder.message)).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText(reminder.message)).toHaveClass(/line-through/);
  const { reminders } = await (await page.request.get("/api/reminders")).json();
  expect(reminders).toHaveLength(1);
  expect(reminders[0].done_at).toBeTruthy();

  const created = await page.request.post("/api/agreements", {
    data: { contractorName: "Rafiq", item: "kurte", quantity: 40, unitRatePaise: 1800 },
  });
  const { agreement } = await created.json();
  const pay = () =>
    page.request.post(`/api/agreements/${agreement.id}/payments`, {
      data: { amountPaise: 30000, idempotencyKey: crypto.randomUUID() },
    });
  const first = await (await pay()).json();
  const second = await (await pay()).json();
  expect(second.possibleDuplicateOf).toBe(first.payment.id);
  // The warning is deliberately soft: it flags the second entry for review
  // but never silently drops a real payment.
  const detail = await (await page.request.get(`/api/agreements/${agreement.id}`)).json();
  expect(detail.ledger.totalPaidPaise).toBe(60000);
});

import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import {
  FIXTURE_PASSWORD,
  FIXTURES,
  LOCAL_SMS_WEBHOOK_SECRET,
  LOCAL_SUPABASE_SERVICE_ROLE_KEY,
  LOCAL_SUPABASE_URL,
} from "./local-supabase";

// Phase 3 E2E gate (Implementation Plan §5): full checkout -> simulated SMS
// webhook POST -> auto-verified -> student auto-enrolled (App Flow J1/J3);
// separately, an amount-mismatch case lands in the manual-review queue and
// an admin resolves it.

async function loginViaUI(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

function orderIdFromUrl(url: string): string {
  const match = /\/checkout\/orders\/([^/]+)\//.exec(url);
  if (!match?.[1]) throw new Error(`Could not extract orderId from ${url}`);
  return match[1];
}

test.describe.serial("Phase 3: checkout -> SMS webhook -> auto-verify -> manual review", () => {
  const courseSlug = `e2e-phase-3-course-${Date.now()}`;
  let courseId: string;

  test("admin creates and publishes a priced course", async ({ page }) => {
    await loginViaUI(page, FIXTURES.admin, FIXTURE_PASSWORD);
    await page.goto("/admin/courses/new");

    await page.getByRole("textbox", { name: "Title" }).fill("E2E Phase 3 Course");
    await page.getByRole("textbox", { name: "Slug" }).fill(courseSlug);
    await page.getByLabel("Type").selectOption("Recorded");
    await page.getByRole("spinbutton", { name: "Price (BDT)" }).fill("1500");
    await page.getByLabel("Instructor").selectOption({ label: "Fixture Instructor One" });
    await page.getByRole("button", { name: "Create course" }).click();

    await expect(page).toHaveURL(/\/admin\/courses$/);
    const courseRow = page.getByRole("row", { name: /E2E Phase 3 Course/ });
    await courseRow.getByRole("button", { name: "Publish" }).click();
    await expect(courseRow.getByText("active")).toBeVisible();

    const supabase = createClient(LOCAL_SUPABASE_URL, LOCAL_SUPABASE_SERVICE_ROLE_KEY);
    const { data: course, error } = await supabase
      .from("courses")
      .select("id")
      .eq("slug", courseSlug)
      .single();
    expect(error).toBeNull();
    courseId = course!.id;
  });

  test("student checks out, SMS webhook auto-verifies, enrollment unlocks", async ({ page }) => {
    await loginViaUI(page, FIXTURES.studentFresh, FIXTURE_PASSWORD);
    await page.goto(`/checkout/${courseId}`);
    await page.getByRole("button", { name: "Continue" }).click();

    await page.waitForURL(/\/checkout\/orders\/.+\/method/);
    const orderId = orderIdFromUrl(page.url());

    await page.getByRole("radio", { name: /bKash/ }).check();
    await page.getByRole("button", { name: "Continue" }).click();

    await page.waitForURL(/\/instructions\?method=bkash/);
    await page.getByRole("link", { name: "I've sent the payment" }).click();

    await page.waitForURL(/\/submit\?method=bkash/);
    await page.getByLabel("Transaction ID").fill("E2E3AUTOMATCH1");
    await page.getByLabel("Amount sent").fill("1500");
    await page.getByLabel("Sender number").fill("01711111111");
    await page.getByRole("button", { name: "Submit" }).click();

    await page.waitForURL(/\/pending$/);
    await expect(page.getByRole("heading", { name: "Verifying your payment" })).toBeVisible();

    // Simulate the Android SMS forwarder's signed POST (FR-VER-3/9).
    const webhookResponse = await page.request.post("/api/webhooks/sms", {
      headers: { "x-webhook-secret": LOCAL_SMS_WEBHOOK_SECRET },
      data: {
        provider: "bkash",
        message:
          "You have received Tk 1,500.00 from 01711111111. Ref 9XXXXX Fee Tk 0.00 Balance Tk 5,000.00 TrxID E2E3AUTOMATCH1 at 20/08/2026 21:00",
      },
    });
    expect(webhookResponse.ok()).toBeTruthy();

    await page.goto(`/checkout/orders/${orderId}/pending`);
    await expect(page.getByRole("heading", { name: "Payment verified" })).toBeVisible();

    await page.goto(`/classroom/${courseId}`);
    await expect(page.getByText("0% complete")).toBeVisible();
  });

  test("amount mismatch lands in manual review, admin approves, student unlocks", async ({
    page,
  }) => {
    await loginViaUI(page, FIXTURES.studentMidProgress, FIXTURE_PASSWORD);
    await page.goto(`/checkout/${courseId}`);
    await page.getByRole("button", { name: "Continue" }).click();

    await page.waitForURL(/\/checkout\/orders\/.+\/method/);
    const orderId = orderIdFromUrl(page.url());

    await page.getByRole("radio", { name: /bKash/ }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.waitForURL(/\/instructions\?method=bkash/);
    await page.getByRole("link", { name: "I've sent the payment" }).click();

    await page.waitForURL(/\/submit\?method=bkash/);
    // Student claims 999, but the SMS below reports 500 -> amount mismatch.
    await page.getByLabel("Transaction ID").fill("E2E3MISMATCH1");
    await page.getByLabel("Amount sent").fill("999");
    await page.getByLabel("Sender number").fill("01722222222");
    await page.getByRole("button", { name: "Submit" }).click();
    await page.waitForURL(/\/pending$/);

    const webhookResponse = await page.request.post("/api/webhooks/sms", {
      headers: { "x-webhook-secret": LOCAL_SMS_WEBHOOK_SECRET },
      data: {
        provider: "bkash",
        message:
          "You have received Tk 500.00 from 01722222222. Ref 9XXXXX Fee Tk 0.00 Balance Tk 5,000.00 TrxID E2E3MISMATCH1 at 20/08/2026 21:05",
      },
    });
    expect(webhookResponse.ok()).toBeTruthy();

    await page.goto(`/checkout/orders/${orderId}/pending`);
    await expect(page.getByRole("heading", { name: "Under review" })).toBeVisible();

    await loginViaUI(page, FIXTURES.admin, FIXTURE_PASSWORD);
    await page.goto("/admin/verification");
    await expect(page.getByText("E2E3MISMATCH1")).toBeVisible();

    const row = page.locator("li").filter({ hasText: "E2E3MISMATCH1" });
    await row.getByRole("button", { name: "Approve" }).click();
    await expect(page.getByText("E2E3MISMATCH1")).not.toBeVisible();

    await loginViaUI(page, FIXTURES.studentMidProgress, FIXTURE_PASSWORD);
    await page.goto(`/checkout/orders/${orderId}/pending`);
    await expect(page.getByRole("heading", { name: "Payment verified" })).toBeVisible();
  });
});

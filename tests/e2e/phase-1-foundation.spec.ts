import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import {
  FIXTURE_PASSWORD,
  FIXTURES,
  LOCAL_SUPABASE_ANON_KEY,
  LOCAL_SUPABASE_URL,
} from "./local-supabase";

// Phase 1 E2E gate (Implementation Plan §2.3/§5): register and log in as
// each seeded role, confirm each lands on its correct dashboard stub, and
// confirm RLS actually blocks cross-role access at the database layer --
// not just that the UI hides a link. Requires the local Supabase stack
// running with fixtures loaded: `supabase start && supabase db reset`.

async function loginViaUI(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  // Wait for the post-login client-side redirect (and its session cookie
  // write) to actually complete before the caller proceeds -- otherwise a
  // subsequent page.goto() can race the in-flight sign-in.
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

test.describe("role login lands on the correct dashboard stub", () => {
  test("student", async ({ page }) => {
    await loginViaUI(page, FIXTURES.studentFresh, FIXTURE_PASSWORD);
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole("heading", { name: /Welcome back/ })).toBeVisible();
  });

  test("instructor", async ({ page }) => {
    await loginViaUI(page, FIXTURES.instructor1, FIXTURE_PASSWORD);
    await expect(page).toHaveURL(/\/instructor$/);
    await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  });

  test("admin", async ({ page }) => {
    await loginViaUI(page, FIXTURES.admin, FIXTURE_PASSWORD);
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  });
});

test.describe("route guard", () => {
  test("unauthenticated visitor hitting a protected route is redirected to login", async ({
    page,
  }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  });

  test("a logged-in student cannot reach /admin -- bounced to their own dashboard", async ({
    page,
  }) => {
    await loginViaUI(page, FIXTURES.studentFresh, FIXTURE_PASSWORD);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/dashboard$/);
  });

  test("a logged-in instructor cannot reach /admin -- bounced to their own dashboard", async ({
    page,
  }) => {
    await loginViaUI(page, FIXTURES.instructor1, FIXTURE_PASSWORD);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/instructor$/);
  });
});

test("a new visitor can self-register and reaches the verify-email screen (FR-ACC-1)", async ({
  page,
}) => {
  const email = `e2e-register-${Date.now()}@fixtures.local`;
  await page.goto("/register");
  await page.getByRole("textbox", { name: "Full name" }).fill("E2E Test User");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(FIXTURE_PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/verify-email/);
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
});

test.describe("RLS enforcement at the database layer (not just the UI)", () => {
  // Direct Supabase queries under each role's own session -- proves the
  // policy itself blocks the read, independent of any app-layer guard.
  // audit_log has rows from seed.sql (enrollment/payment inserts fire the
  // audit trigger), so an admin genuinely sees rows while a student sees
  // none -- not just an empty table either way.

  test("a student's session reads zero audit_log rows", async () => {
    const supabase = createClient(LOCAL_SUPABASE_URL, LOCAL_SUPABASE_ANON_KEY);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: FIXTURES.studentFresh,
      password: FIXTURE_PASSWORD,
    });
    expect(signInError).toBeNull();

    const { data, error } = await supabase.from("audit_log").select("id");
    expect(error).toBeNull();
    expect(data).toEqual([]);
  });

  test("an admin's session reads audit_log rows seeded by fixture setup", async () => {
    const supabase = createClient(LOCAL_SUPABASE_URL, LOCAL_SUPABASE_ANON_KEY);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: FIXTURES.admin,
      password: FIXTURE_PASSWORD,
    });
    expect(signInError).toBeNull();

    const { data, error } = await supabase.from("audit_log").select("id");
    expect(error).toBeNull();
    expect(data?.length ?? 0).toBeGreaterThan(0);
  });

  test("a banned student's RLS session reads zero content blocks for a non-preview lesson", async () => {
    const supabase = createClient(LOCAL_SUPABASE_URL, LOCAL_SUPABASE_ANON_KEY);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: FIXTURES.studentBanned,
      password: FIXTURE_PASSWORD,
    });
    expect(signInError).toBeNull();

    // Since migration 0015, a non-preview lesson's ROW (title) is publicly
    // readable as part of the syllabus tree -- that's by design (App Flow
    // PUB-02). What must still be blocked for a banned student is the
    // lesson's CONTENT: is_enrolled_active() requires status = 'active',
    // so content_blocks_select_enrolled genuinely denies it, even though
    // the underlying enrollment row still exists (progress preserved, per
    // FR-PRG-6).
    const { data: blocks, error } = await supabase
      .from("content_blocks")
      .select("id")
      .eq("lesson_id", "55555555-5555-5555-5555-555555555572"); // non-preview fixture lesson
    expect(error).toBeNull();
    expect(blocks ?? []).toEqual([]);
  });
});

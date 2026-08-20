import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import {
  FIXTURE_PASSWORD,
  FIXTURES,
  LOCAL_SUPABASE_SERVICE_ROLE_KEY,
  LOCAL_SUPABASE_URL,
} from "./local-supabase";

// Phase 2 E2E gate (Implementation Plan §5): instructor builds a course
// with a mixed lesson (text + preview flag) -> admin manually enrolls a
// fixture student -> student watches, marks progress, completion percent
// updates. Roughly App Flow J1 minus its payment leg. Runs serially since
// each step depends on state the previous step created.
//
// Video upload is NOT exercised here (kept out of the automated suite to
// avoid hitting the real Bunny API and its cost/flakiness on every CI
// run) -- it was verified manually against the live Bunny Stream API
// during development (create + upload + status check, then deleted).
// This spec covers the text-block path, which exercises the identical
// content_blocks/progress-tracking machinery.

async function loginViaUI(page: Page, email: string, password: string) {
  await page.goto("/login");
  await page.getByRole("textbox", { name: "Email" }).fill(email);
  await page.getByRole("textbox", { name: "Password" }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"));
}

test.describe.serial("Phase 2: instructor builds -> admin enrolls -> student progresses", () => {
  const courseSlug = `e2e-phase-2-course-${Date.now()}`;
  let courseId: string;

  test("admin creates a course and assigns an instructor", async ({ page }) => {
    await loginViaUI(page, FIXTURES.admin, FIXTURE_PASSWORD);
    await page.goto("/admin/courses/new");

    await page.getByRole("textbox", { name: "Title" }).fill("E2E Phase 2 Course");
    await page.getByRole("textbox", { name: "Slug" }).fill(courseSlug);
    await page.getByLabel("Type").selectOption("Mixed");
    await page.getByRole("spinbutton", { name: "Price (BDT)" }).fill("1000");
    await page.getByLabel("Instructor").selectOption({ label: "Fixture Instructor One" });
    await page.getByRole("button", { name: "Create course" }).click();

    await expect(page).toHaveURL(/\/admin\/courses$/);
    await expect(page.getByRole("link", { name: "E2E Phase 2 Course" })).toBeVisible();

    // New courses default to draft (FR-CRS-9) -- publish it so it's
    // selectable in the admin-enroll dropdown later, exercising
    // CourseStatusActions along the way.
    const courseRow = page.getByRole("row", { name: /E2E Phase 2 Course/ });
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

  test("instructor builds a module -> submodule -> preview lesson -> text block", async ({
    page,
  }) => {
    await loginViaUI(page, FIXTURES.instructor1, FIXTURE_PASSWORD);
    await page.goto(`/instructor/courses/${courseId}`);

    // <details> maps to role "group" but has no accessible name of its own
    // (only its <summary> child does) -- locate by content instead.
    await page.getByText("+ Add module").click();
    await page.getByRole("textbox", { name: "Module title" }).fill("Module 1");
    await page
      .locator("details")
      .filter({ hasText: "+ Add module" })
      .getByRole("button", { name: "Add" })
      .click();
    await expect(page.getByRole("heading", { name: "Module 1" })).toBeVisible();

    await page.getByText("+ Add submodule").click();
    await page.getByRole("textbox", { name: "Submodule title" }).fill("Submodule 1");
    await page
      .locator("details")
      .filter({ hasText: "+ Add submodule" })
      .getByRole("button", { name: "Add" })
      .click();
    await expect(page.getByRole("heading", { name: "Submodule 1" })).toBeVisible();

    await page.getByText("+ Add lesson").click();
    await page.getByRole("textbox", { name: "Lesson title" }).fill("Lesson 1");
    await page.getByRole("checkbox", { name: "Free preview" }).check();
    await page
      .locator("details")
      .filter({ hasText: "+ Add lesson" })
      .getByRole("button", { name: "Add" })
      .click();
    await expect(page.getByText("Free preview")).toBeVisible();

    await page.getByText("+ Add text block").click();
    await page
      .getByRole("textbox", { name: "Markdown content" })
      .fill("This is the lesson content.");
    await page
      .locator("details")
      .filter({ hasText: "+ Add text block" })
      .getByRole("button", { name: "Add" })
      .click();
    await expect(page.getByText(/This is the lesson content/)).toBeVisible();
  });

  test("admin enrolls the fixture student into the new course", async ({ page }) => {
    await loginViaUI(page, FIXTURES.admin, FIXTURE_PASSWORD);
    await page.goto("/admin/enroll");

    await page
      .getByLabel("Student")
      .selectOption({ label: `Fixture Student Fresh (${FIXTURES.studentFresh})` });
    await page.getByLabel("Course").selectOption({ label: "E2E Phase 2 Course" });
    await page.getByRole("button", { name: "Enroll" }).click();

    await expect(page).toHaveURL(/enrolled=1/);
  });

  test("student sees the course, marks the lesson read, completion hits 100%", async ({ page }) => {
    await loginViaUI(page, FIXTURES.studentFresh, FIXTURE_PASSWORD);
    await page.goto(`/classroom/${courseId}`);

    await expect(page.getByText("0% complete")).toBeVisible();
    await page.getByRole("link", { name: /Lesson 1/ }).click();

    await expect(page.getByText("This is the lesson content.")).toBeVisible();
    await page.getByRole("button", { name: "Mark as read" }).click();
    await expect(page.getByRole("button", { name: "Mark as read" })).not.toBeVisible();

    await page.goto(`/classroom/${courseId}`);
    await expect(page.getByText("100% complete")).toBeVisible();
  });
});

// Supabase CLI's published local-dev demo values -- identical on every
// unconfigured `supabase init` project (see supabase/config.toml's
// project_id "byag" + the default local JWT_SECRET). Not a real secret;
// only valid against a locally-running `supabase start` stack, never the
// deployed project. Safe to commit.
export const LOCAL_SUPABASE_URL = "http://127.0.0.1:54321";
export const LOCAL_SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";
export const LOCAL_SUPABASE_SERVICE_ROLE_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImV4cCI6MTk4MzgxMjk5Nn0.EGIM96RAZx35lJzdJsyH-qQwv8Hdp7fsn3W0YpN81IU";

export const FIXTURE_PASSWORD = "fixture-password-123";

// Fixed local-only value for the SMS webhook's shared-secret header
// (FR-VER-9) -- set explicitly in playwright.config.ts's webServer.env so
// the E2E spec doesn't depend on whatever happens to be in .env.local.
export const LOCAL_SMS_WEBHOOK_SECRET = "e2e-local-sms-webhook-secret";

export const FIXTURES = {
  admin: "admin@fixtures.local",
  instructor1: "instructor1@fixtures.local",
  instructor2: "instructor2@fixtures.local",
  studentFresh: "student-fresh@fixtures.local",
  studentMidProgress: "student-midprogress@fixtures.local",
  studentCompleted: "student-completed@fixtures.local",
  studentBanned: "student-banned@fixtures.local",
  studentSuspended: "student-suspended@fixtures.local",
} as const;

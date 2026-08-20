import { defineConfig, devices } from "@playwright/test";
import {
  LOCAL_SMS_WEBHOOK_SECRET,
  LOCAL_SUPABASE_ANON_KEY,
  LOCAL_SUPABASE_SERVICE_ROLE_KEY,
  LOCAL_SUPABASE_URL,
} from "./tests/e2e/local-supabase";

// E2E runs against the LOCAL, seed.sql-fixtured Supabase stack (`supabase
// start` + `supabase db reset`), never the deployed project — per
// Implementation Plan §2.2/§2.3. These are Supabase CLI's published,
// well-known local-dev demo keys (identical on every unconfigured local
// project), not a secret — see tests/e2e/local-supabase.ts.
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3002",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run build && npm run start",
    url: "http://localhost:3002",
    reuseExistingServer: !process.env.CI,
    env: {
      NEXT_PUBLIC_APP_URL: "http://localhost:3002",
      NEXT_PUBLIC_SUPABASE_URL: LOCAL_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: LOCAL_SUPABASE_ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: LOCAL_SUPABASE_SERVICE_ROLE_KEY,
      SMS_WEBHOOK_SECRET: LOCAL_SMS_WEBHOOK_SECRET,
    },
  },
});

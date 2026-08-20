-- ============================================================================
-- 0014_grant_public_schema_privileges.sql
-- Fix: no prior migration ever grants base table privileges to anon /
-- authenticated / service_role. RLS policies exist throughout the schema,
-- but Postgres requires BOTH a table-level GRANT and a passing RLS policy
-- -- without the GRANT, every query is rejected before RLS is even
-- evaluated ("permission denied for table X" / 403 from PostgREST).
--
-- Discovered while running the Phase 1 E2E suite (tests/e2e/phase-1-
-- foundation.spec.ts) against a fresh local `supabase start` instance: this
-- CLI version defaults to NOT auto-exposing new public-schema tables (the
-- newer, stricter Supabase default -- see supabase/config.toml's own
-- comment on `auto_expose_new_tables`). The deployed remote project
-- happened to work because it auto-granted under an older/different
-- default, which is not something later phases, CI, or a fresh project can
-- rely on.
--
-- RLS remains the actual per-row security boundary (CLAUDE.md: "RLS on
-- every table -- access rules live in the database, not just the app").
-- This migration only makes tables reachable at the privilege layer; every
-- existing RLS policy still fully governs which rows are visible.
-- `ALTER DEFAULT PRIVILEGES` ensures any table added in a later phase
-- inherits this automatically, so this class of bug can't recur silently.
-- ============================================================================

grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to anon, authenticated, service_role;
grant all on all sequences in schema public to anon, authenticated, service_role;
grant all on all routines in schema public to anon, authenticated, service_role;

alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to anon, authenticated, service_role;

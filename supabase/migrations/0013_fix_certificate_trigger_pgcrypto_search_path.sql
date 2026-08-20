-- ============================================================================
-- 0013_fix_certificate_trigger_pgcrypto_search_path.sql
-- Fix: 0011 pinned every SECURITY DEFINER function to `set search_path =
-- public` to close the search-path-hijacking hole (correct in general), but
-- issue_certificate_on_completion() calls gen_random_bytes(), which lives in
-- pgcrypto -- installed by Supabase into the `extensions` schema, not
-- `public`. That made certificate auto-issuance throw
-- "function gen_random_bytes(integer) does not exist" the moment a student's
-- completion_percent actually reached 100, discovered while testing
-- supabase/seed.sql against a local instance (Implementation Plan section 2.4).
-- Same known issue lives on the deployed remote project (migrations 0001-12
-- already pushed there) until this is applied too.
--
-- Fix: add `extensions` to this function's search_path alongside `public`.
-- No other SECURITY DEFINER function in the schema calls a pgcrypto
-- function (grep audit: only gen_random_uuid() elsewhere, which is a native
-- Postgres 13+ builtin, not pgcrypto, and only appears as a column default,
-- never inside a search_path-restricted function body) -- see the audit in
-- this migration's PR/commit for the exact grep.
-- ============================================================================

create or replace function issue_certificate_on_completion()
returns trigger language plpgsql security definer set search_path = public, extensions as $$
declare
  v_code text;
begin
  if new.completion_percent = 100 and old.completion_percent is distinct from 100 then
    v_code := encode(gen_random_bytes(6), 'hex');
    insert into certificates (student_id, course_id, verify_code)
    values (new.student_id, new.course_id, v_code)
    on conflict (student_id, course_id) do nothing;

    insert into jobs (job_type, payload)
    values ('send_email', jsonb_build_object(
      'template', 'certificate_issued', 'student_id', new.student_id, 'course_id', new.course_id
    ));
  end if;
  return new;
end;
$$;

-- ============================================================================
-- supabase/seed.sql
-- Fixed fixture set, per Implementation Plan v0.1 section 2.4. Run automatically by
-- `supabase db reset` (local dev, Docker) and by CI before the Playwright
-- suite. Idempotent: every insert targets a fixed UUID with ON CONFLICT DO
-- NOTHING, safe to re-run without manual cleanup.
--
-- Password for every fixture user: fixture-password-123
--
-- Covers, deliberately:
--   1 admin, 2 instructors (co-instructors on the active course),
--   5 students: fresh/no-enrollment, mid-progress, completed+certificate,
--     banned-from-course, suspended-account,
--   3 courses across lifecycle states: active (full tree, preview lesson,
--     live session), draft, archived,
--   5 orders/payments across states: pending (mid-verification), completed,
--     completed-with-overdue-installment, and two more completed via
--     different payment methods (nagad, bank_transfer).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Users: insert directly into auth.users + auth.identities (the standard
-- local-Supabase seeding pattern -- GoTrue reads these tables directly, no
-- Admin API call needed). handle_new_auth_user() (0001/0010/0012) fires on
-- each insert and auto-creates the matching profiles row, reading full_name
-- from raw_user_meta_data. We then UPDATE role/status where it isn't the
-- 'student'/'active' default.
-- ---------------------------------------------------------------------------

insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password,
  email_confirmed_at, last_sign_in_at, raw_app_meta_data, raw_user_meta_data,
  created_at, updated_at, confirmation_token, email_change, email_change_token_new, recovery_token
) values
  ('00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111', 'authenticated', 'authenticated',
   'admin@fixtures.local', crypt('fixture-password-123', gen_salt('bf')), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Fixture Admin"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222221', 'authenticated', 'authenticated',
   'instructor1@fixtures.local', crypt('fixture-password-123', gen_salt('bf')), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Fixture Instructor One"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '22222222-2222-2222-2222-222222222222', 'authenticated', 'authenticated',
   'instructor2@fixtures.local', crypt('fixture-password-123', gen_salt('bf')), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Fixture Instructor Two"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333331', 'authenticated', 'authenticated',
   'student-fresh@fixtures.local', crypt('fixture-password-123', gen_salt('bf')), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Fixture Student Fresh"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333332', 'authenticated', 'authenticated',
   'student-midprogress@fixtures.local', crypt('fixture-password-123', gen_salt('bf')), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Fixture Student Mid-Progress"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333333', 'authenticated', 'authenticated',
   'student-completed@fixtures.local', crypt('fixture-password-123', gen_salt('bf')), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Fixture Student Completed"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333334', 'authenticated', 'authenticated',
   'student-banned@fixtures.local', crypt('fixture-password-123', gen_salt('bf')), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Fixture Student Banned"}', now(), now(), '', '', '', ''),
  ('00000000-0000-0000-0000-000000000000', '33333333-3333-3333-3333-333333333335', 'authenticated', 'authenticated',
   'student-suspended@fixtures.local', crypt('fixture-password-123', gen_salt('bf')), now(), now(),
   '{"provider":"email","providers":["email"]}', '{"full_name":"Fixture Student Suspended"}', now(), now(), '', '', '', '')
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now(), now()
from auth.users u
where u.id in (
  '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222221',
  '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333331',
  '33333333-3333-3333-3333-333333333332', '33333333-3333-3333-3333-333333333333',
  '33333333-3333-3333-3333-333333333334', '33333333-3333-3333-3333-333333333335'
)
on conflict do nothing;

update profiles set role = 'admin' where id = '11111111-1111-1111-1111-111111111111';
update profiles set role = 'instructor' where id in ('22222222-2222-2222-2222-222222222221', '22222222-2222-2222-2222-222222222222');
update profiles
  set status = 'suspended', suspended_at = now(), suspended_by = '11111111-1111-1111-1111-111111111111',
      suspended_reason = 'Fixture: suspended account state (FR-ACC-4)'
  where id = '33333333-3333-3333-3333-333333333335';

-- ---------------------------------------------------------------------------
-- Courses: active (full tree), draft, archived.
-- ---------------------------------------------------------------------------
insert into courses (id, slug, title, description, type, status, outcomes, price_amount, created_by)
values
  ('44444444-4444-4444-4444-444444444441', 'foundations-of-web-dev', 'Foundations of Web Development',
   'A mixed-format course combining recorded lessons, live sessions, and text content.',
   'mixed', 'active', array['Build a responsive website', 'Understand the request/response cycle'],
   2999.00, '22222222-2222-2222-2222-222222222221'),
  ('44444444-4444-4444-4444-444444444442', 'advanced-react-patterns', 'Advanced React Patterns',
   'Draft course, not yet published.', 'recorded', 'draft', array['TBD'], 3999.00,
   '22222222-2222-2222-2222-222222222222'),
  ('44444444-4444-4444-4444-444444444443', 'intro-to-databases-2025', 'Intro to Databases (2025 cohort)',
   'Archived after its cohort ended; retained for admin visibility.', 'live_cohort', 'archived',
   array['Design a normalized schema'], 1999.00, '22222222-2222-2222-2222-222222222221')
on conflict (id) do nothing;

insert into instructor_assignments (course_id, instructor_id) values
  ('44444444-4444-4444-4444-444444444441', '22222222-2222-2222-2222-222222222221'),
  ('44444444-4444-4444-4444-444444444441', '22222222-2222-2222-2222-222222222222'),
  ('44444444-4444-4444-4444-444444444442', '22222222-2222-2222-2222-222222222222'),
  ('44444444-4444-4444-4444-444444444443', '22222222-2222-2222-2222-222222222221')
on conflict do nothing;

insert into course_installment_plans (course_id, installment_number, amount, due_days_after_enrollment) values
  ('44444444-4444-4444-4444-444444444441', 1, 1500.00, 0),
  ('44444444-4444-4444-4444-444444444441', 2, 1499.00, 30)
on conflict do nothing;

-- Active course tree: 1 module -> 1 submodule -> 2 lessons (first is the
-- free preview) -> 2 content blocks each (video + text).
insert into modules (id, course_id, title, position) values
  ('55555555-5555-5555-5555-555555555551', '44444444-4444-4444-4444-444444444441', 'Getting Started', 1)
on conflict (id) do nothing;

insert into submodules (id, module_id, title, position) values
  ('55555555-5555-5555-5555-555555555561', '55555555-5555-5555-5555-555555555551', 'Orientation', 1)
on conflict (id) do nothing;

insert into lessons (id, submodule_id, title, position, is_preview) values
  ('55555555-5555-5555-5555-555555555571', '55555555-5555-5555-5555-555555555561', 'Welcome and Course Overview', 1, true),
  ('55555555-5555-5555-5555-555555555572', '55555555-5555-5555-5555-555555555561', 'Setting Up Your Environment', 2, false)
on conflict (id) do nothing;

insert into videos (id, bunny_library_id, bunny_video_guid, status, duration_seconds, uploaded_by) values
  ('66666666-6666-6666-6666-666666666661', 'fixture-library', 'fixture-video-welcome', 'ready', 180, '22222222-2222-2222-2222-222222222221'),
  ('66666666-6666-6666-6666-666666666662', 'fixture-library', 'fixture-video-setup', 'ready', 420, '22222222-2222-2222-2222-222222222221')
on conflict (id) do nothing;

insert into content_blocks (id, lesson_id, block_type, position, payload) values
  ('77777777-7777-7777-7777-777777777771', '55555555-5555-5555-5555-555555555571', 'video', 1,
   jsonb_build_object('video_id', '66666666-6666-6666-6666-666666666661')),
  ('77777777-7777-7777-7777-777777777772', '55555555-5555-5555-5555-555555555571', 'text', 2,
   jsonb_build_object('content_markdown', 'Welcome to the course. Here is what to expect.')),
  ('77777777-7777-7777-7777-777777777773', '55555555-5555-5555-5555-555555555572', 'video', 1,
   jsonb_build_object('video_id', '66666666-6666-6666-6666-666666666662')),
  ('77777777-7777-7777-7777-777777777774', '55555555-5555-5555-5555-555555555572', 'text', 2,
   jsonb_build_object('content_markdown', 'Install Node 22 and clone the starter repo.'))
on conflict (id) do nothing;

insert into live_sessions (id, course_id, title, scheduled_at, duration_minutes, meeting_url) values
  ('88888888-8888-8888-8888-888888888881', '44444444-4444-4444-4444-444444444441',
   'Week 1 Live Q&A', now() + interval '3 days', 60, 'https://meet.example.com/fixture-session')
on conflict (id) do nothing;

insert into attendance (live_session_id, student_id, present, marked_by) values
  ('88888888-8888-8888-8888-888888888881', '33333333-3333-3333-3333-333333333332', true, '22222222-2222-2222-2222-222222222221'),
  ('88888888-8888-8888-8888-888888888881', '33333333-3333-3333-3333-333333333333', true, '22222222-2222-2222-2222-222222222221')
on conflict do nothing;

-- ---------------------------------------------------------------------------
-- Orders / payments / installments / pending verification, varied states.
-- ---------------------------------------------------------------------------

-- 1) Fresh student: checkout started, TrxID submitted, still awaiting SMS
--    match (PAY-05 pending state). No enrollment yet -- stays "fresh".
insert into orders (id, student_id, status, subtotal_amount, discount_amount, total_amount) values
  ('99999999-9999-9999-9999-999999999991', '33333333-3333-3333-3333-333333333331', 'pending', 2999.00, 0, 2999.00)
on conflict (id) do nothing;
insert into order_items (id, order_id, item_type, course_id, unit_price_amount) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa1', '99999999-9999-9999-9999-999999999991', 'course',
   '44444444-4444-4444-4444-444444444441', 2999.00)
on conflict (id) do nothing;
insert into pending_verifications (id, order_id, method, submitted_trx_id, submitted_amount, submitted_sender_msisdn, status) values
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '99999999-9999-9999-9999-999999999991', 'bkash', 'FIXTUREPENDINGTRX01', 2999.00, '01700000001', 'pending')
on conflict (id) do nothing;

-- 2) Mid-progress student: completed order (single payment, bKash), enrolled,
--    2 of 4 content blocks completed (50%).
insert into orders (id, student_id, status, subtotal_amount, discount_amount, total_amount) values
  ('99999999-9999-9999-9999-999999999992', '33333333-3333-3333-3333-333333333332', 'completed', 2999.00, 0, 2999.00)
on conflict (id) do nothing;
insert into order_items (id, order_id, item_type, course_id, unit_price_amount) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2', '99999999-9999-9999-9999-999999999992', 'course',
   '44444444-4444-4444-4444-444444444441', 2999.00)
on conflict (id) do nothing;
insert into payments (id, order_id, kind, method, amount, trx_id, sender_msisdn) values
  ('cccccccc-cccc-cccc-cccc-ccccccccccc2', '99999999-9999-9999-9999-999999999992', 'payment', 'bkash', 2999.00, 'FIXTURETRX002', '01700000002')
on conflict (id) do nothing;
insert into enrollments (student_id, course_id, status, source, order_item_id) values
  ('33333333-3333-3333-3333-333333333332', '44444444-4444-4444-4444-444444444441', 'active', 'self', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa2')
on conflict (student_id, course_id) do nothing;
insert into block_progress (student_id, content_block_id, status, completed_at) values
  ('33333333-3333-3333-3333-333333333332', '77777777-7777-7777-7777-777777777771', 'completed', now()),
  ('33333333-3333-3333-3333-333333333332', '77777777-7777-7777-7777-777777777772', 'completed', now())
on conflict (student_id, content_block_id) do nothing;

-- 3) Completed student: order uses installments -- installment 1 paid (grants
--    full access per FR-PAY-2), installment 2 overdue. All 4 blocks
--    completed -> completion_percent hits 100 -> certificate auto-issues
--    (issue_certificate_on_completion trigger, 0009/0011).
insert into orders (id, student_id, status, subtotal_amount, discount_amount, total_amount) values
  ('99999999-9999-9999-9999-999999999993', '33333333-3333-3333-3333-333333333333', 'completed', 2999.00, 0, 2999.00)
on conflict (id) do nothing;
insert into order_items (id, order_id, item_type, course_id, unit_price_amount, uses_installments) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', '99999999-9999-9999-9999-999999999993', 'course',
   '44444444-4444-4444-4444-444444444441', 2999.00, true)
on conflict (id) do nothing;
insert into payments (id, order_id, kind, method, amount, trx_id, sender_msisdn) values
  ('cccccccc-cccc-cccc-cccc-ccccccccccc3', '99999999-9999-9999-9999-999999999993', 'payment', 'bkash', 1500.00, 'FIXTURETRX003A', '01700000003')
on conflict (id) do nothing;
insert into installments (id, order_item_id, installment_number, amount, due_at, status, paid_payment_id) values
  ('dddddddd-dddd-dddd-dddd-ddddddddddd1', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 1, 1500.00, now() - interval '30 days', 'paid', 'cccccccc-cccc-cccc-cccc-ccccccccccc3'),
  ('dddddddd-dddd-dddd-dddd-ddddddddddd2', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3', 2, 1499.00, now() - interval '5 days', 'overdue', null)
on conflict (id) do nothing;
insert into enrollments (student_id, course_id, status, source, order_item_id) values
  ('33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444441', 'active', 'self', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa3')
on conflict (student_id, course_id) do nothing;
insert into block_progress (student_id, content_block_id, status, completed_at) values
  ('33333333-3333-3333-3333-333333333333', '77777777-7777-7777-7777-777777777771', 'completed', now()),
  ('33333333-3333-3333-3333-333333333333', '77777777-7777-7777-7777-777777777772', 'completed', now()),
  ('33333333-3333-3333-3333-333333333333', '77777777-7777-7777-7777-777777777773', 'completed', now()),
  ('33333333-3333-3333-3333-333333333333', '77777777-7777-7777-7777-777777777774', 'completed', now())
on conflict (student_id, content_block_id) do nothing;

-- 4) Banned student: completed order (Nagad), enrolled, then banned from
--    this specific course. Progress preserved, access blocked (FR-ENR-2).
insert into orders (id, student_id, status, subtotal_amount, discount_amount, total_amount) values
  ('99999999-9999-9999-9999-999999999994', '33333333-3333-3333-3333-333333333334', 'completed', 2999.00, 0, 2999.00)
on conflict (id) do nothing;
insert into order_items (id, order_id, item_type, course_id, unit_price_amount) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', '99999999-9999-9999-9999-999999999994', 'course',
   '44444444-4444-4444-4444-444444444441', 2999.00)
on conflict (id) do nothing;
insert into payments (id, order_id, kind, method, amount, trx_id, sender_msisdn) values
  ('cccccccc-cccc-cccc-cccc-ccccccccccc4', '99999999-9999-9999-9999-999999999994', 'payment', 'nagad', 2999.00, 'FIXTURETRX004', '01700000004')
on conflict (id) do nothing;
insert into enrollments (student_id, course_id, status, source, order_item_id, banned_at, banned_by, banned_reason) values
  ('33333333-3333-3333-3333-333333333334', '44444444-4444-4444-4444-444444444441', 'banned', 'self',
   'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa4', now(), '11111111-1111-1111-1111-111111111111',
   'Fixture: banned-from-course state (FR-ENR-2)')
on conflict (student_id, course_id) do nothing;

-- 5) Suspended-account student: completed order (bank transfer -- always
--    manually verified, never auto-matched), enrolled. Account suspension
--    is set on the profile above (FR-ACC-4), independent of this enrollment.
insert into orders (id, student_id, status, subtotal_amount, discount_amount, total_amount) values
  ('99999999-9999-9999-9999-999999999995', '33333333-3333-3333-3333-333333333335', 'completed', 2999.00, 0, 2999.00)
on conflict (id) do nothing;
insert into order_items (id, order_id, item_type, course_id, unit_price_amount) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5', '99999999-9999-9999-9999-999999999995', 'course',
   '44444444-4444-4444-4444-444444444441', 2999.00)
on conflict (id) do nothing;
insert into payments (id, order_id, kind, method, amount, entered_by, notes) values
  ('cccccccc-cccc-cccc-cccc-ccccccccccc5', '99999999-9999-9999-9999-999999999995', 'payment', 'bank_transfer', 2999.00,
   '11111111-1111-1111-1111-111111111111', 'Fixture: manually verified bank transfer')
on conflict (id) do nothing;
insert into enrollments (student_id, course_id, status, source, order_item_id) values
  ('33333333-3333-3333-3333-333333333335', '44444444-4444-4444-4444-444444444441', 'active', 'self', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaa5')
on conflict (student_id, course_id) do nothing;

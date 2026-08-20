-- ============================================================================
-- 0011_fix_security_definer_search_path.sql
-- Completes the fix started in 0010: every SECURITY DEFINER function must
-- pin search_path explicitly, not just handle_new_auth_user(). Without it,
-- an unqualified object reference (profiles, enrollments, ...) resolves
-- against the CALLER's session search_path rather than a fixed, trusted one
-- -- the standard Postgres "search_path hijacking" risk for SECURITY DEFINER
-- functions, and exactly what `supabase db lint` flags as
-- function_search_path_mutable.
--
-- This matters more here than in a typical app: is_admin(), is_instructor(),
-- is_instructor_of(), is_enrolled_active(), and lesson_is_unlocked() are the
-- functions every RLS policy in this schema is built from (Backend Schema
-- §4.2) -- RLS is this app's entire security boundary (CLAUDE.md). The
-- payment/audit functions (match_pending_verification, audit_trigger_fn,
-- issue_certificate_on_completion, purge_soft_deleted) are the financial-
-- integrity guarantees CLAUDE.md calls non-negotiable.
--
-- No behavior changes: every function body below is byte-for-byte identical
-- to its prior definition, with `set search_path = public` added to the
-- function signature. CREATE OR REPLACE is safe here because no argument
-- or return type changes.
-- ============================================================================

-- --- 0001: profile-only RLS helpers -----------------------------------------

create or replace function is_admin() returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function is_instructor() returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = 'instructor'
  );
$$;

create or replace function current_profile_status() returns text
  language sql stable security definer set search_path = public as $$
  select status from profiles where id = auth.uid();
$$;

-- --- 0002: course/enrollment-scoped RLS helper ------------------------------

create or replace function is_instructor_of(p_course_id uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from instructor_assignments
    where course_id = p_course_id and instructor_id = auth.uid()
  );
$$;

-- --- 0003: enrollment/progress helpers + trigger ----------------------------

create or replace function is_enrolled_active(p_course_id uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from enrollments
    where course_id = p_course_id and student_id = auth.uid() and status = 'active'
  );
$$;

create or replace function lesson_is_unlocked(p_lesson_id uuid, p_student_id uuid) returns boolean
  language sql stable security definer set search_path = public as $$
  select case l.drip_mode
    when 'immediate' then true
    when 'absolute_date' then now() >= l.drip_unlock_at
    when 'relative_to_enrollment' then now() >= (
      select e.enrolled_at + make_interval(days => l.drip_unlock_offset_days)
      from enrollments e
      join submodules s on s.id = l.submodule_id
      join modules m on m.id = s.module_id
      where e.course_id = m.course_id and e.student_id = p_student_id
    )
  end
  from lessons l where l.id = p_lesson_id;
$$;

create or replace function recompute_enrollment_progress()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  v_course_id uuid;
  v_total_blocks int;
  v_completed_blocks int;
  v_percent numeric(5,2);
begin
  select m.course_id into v_course_id
  from content_blocks cb
  join lessons l on l.id = cb.lesson_id
  join submodules s on s.id = l.submodule_id
  join modules m on m.id = s.module_id
  where cb.id = coalesce(new.content_block_id, old.content_block_id);

  select count(*), count(*) filter (where bp.status = 'completed')
    into v_total_blocks, v_completed_blocks
  from content_blocks cb
  join lessons l on l.id = cb.lesson_id
  join submodules s on s.id = l.submodule_id
  join modules m on m.id = s.module_id
  left join block_progress bp
    on bp.content_block_id = cb.id and bp.student_id = coalesce(new.student_id, old.student_id)
  where m.course_id = v_course_id and cb.deleted_at is null;

  v_percent := case when v_total_blocks = 0 then 0
    else round(100.0 * v_completed_blocks / v_total_blocks, 2) end;

  update enrollments
  set completion_percent = v_percent,
      completed_at = case when v_percent = 100 and completed_at is null then now()
                           when v_percent < 100 then null
                           else completed_at end
  where course_id = v_course_id and student_id = coalesce(new.student_id, old.student_id);

  return new;
end;
$$;

-- --- 0005: assessment RLS helper --------------------------------------------

create or replace function assessment_course_id(p_assessment_id uuid) returns uuid
  language sql stable security definer set search_path = public as $$
  select coalesce(
    (select m.course_id from assessments a
     join lessons l on l.id = a.lesson_id
     join submodules s on s.id = l.submodule_id
     join modules m on m.id = s.module_id
     where a.id = p_assessment_id),
    (select m.course_id from assessments a
     join modules m on m.id = a.module_id
     where a.id = p_assessment_id)
  );
$$;

-- --- 0007: the verification/auto-enrollment engine --------------------------

create or replace function match_pending_verification(p_pending_verification_id uuid)
returns text -- 'matched' | 'no_match' | 'amount_mismatch'
language plpgsql security definer set search_path = public as $$
declare
  v_pv pending_verifications%rowtype;
  v_txn received_transactions%rowtype;
  v_order orders%rowtype;
  v_item order_items%rowtype;
  v_payment_id uuid;
begin
  select * into v_pv from pending_verifications where id = p_pending_verification_id for update;
  if v_pv.status <> 'pending' then
    return v_pv.status;
  end if;

  select * into v_txn from received_transactions
  where provider = case v_pv.method when 'bkash' then 'bkash' when 'nagad' then 'nagad' end
    and parsed_trx_id = v_pv.submitted_trx_id
    and consumed_by_pending_verification_id is null
  for update;

  if not found then
    return 'no_match';
  end if;

  if v_txn.parsed_amount <> v_pv.submitted_amount then
    update pending_verifications set status = 'manual_review', updated_at = now()
    where id = p_pending_verification_id;
    return 'amount_mismatch';
  end if;

  -- Consume the transaction (one-to-one guard) and record the payment.
  update received_transactions set consumed_by_pending_verification_id = p_pending_verification_id
  where id = v_txn.id;

  insert into payments (order_id, kind, method, amount, trx_id, sender_msisdn, pending_verification_id)
  values (v_pv.order_id, 'payment', v_pv.method, v_pv.submitted_amount, v_pv.submitted_trx_id,
          v_pv.submitted_sender_msisdn, p_pending_verification_id)
  returning id into v_payment_id;

  update pending_verifications
  set status = 'matched', matched_transaction_id = v_txn.id, resolved_at = now()
  where id = p_pending_verification_id;

  if v_pv.installment_id is not null then
    update installments set status = 'paid', paid_payment_id = v_payment_id where id = v_pv.installment_id;
  else
    -- First/full payment: mark the order complete and auto-enroll (FR-VER-8).
    update orders set status = 'completed' where id = v_pv.order_id;

    for v_item in select * from order_items where order_id = v_pv.order_id loop
      if v_item.item_type = 'course' then
        insert into enrollments (student_id, course_id, source, order_item_id)
        values ((select student_id from orders where id = v_pv.order_id), v_item.course_id, 'self', v_item.id)
        on conflict (student_id, course_id) do nothing;
      elsif v_item.item_type = 'bundle' then
        insert into enrollments (student_id, course_id, source, order_item_id)
        select (select student_id from orders where id = v_pv.order_id), bi.course_id, 'self', v_item.id
        from bundle_items bi where bi.bundle_id = v_item.bundle_id
        on conflict (student_id, course_id) do nothing;
      end if;
      -- resource-type items are fulfilled via signed download link generation
      -- at the API layer, not an enrollment row.
    end loop;
  end if;

  insert into jobs (job_type, payload) values ('send_email', jsonb_build_object(
    'template', 'payment_verified', 'order_id', v_pv.order_id
  ));

  return 'matched';
end;
$$;

-- --- 0009: audit trigger, certificate issuance, retention purge -------------

create or replace function audit_trigger_fn()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into audit_log (actor_id, action, entity_type, entity_id, before, after)
  values (
    auth.uid(),
    lower(tg_table_name) || '.' || lower(tg_op),
    tg_table_name,
    coalesce(new.id, old.id),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end
  );
  return coalesce(new, old);
end;
$$;

create or replace function issue_certificate_on_completion()
returns trigger language plpgsql security definer set search_path = public as $$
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

create or replace function purge_soft_deleted()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_cutoff timestamptz := now() - interval '30 days';
begin
  delete from content_blocks where deleted_at is not null and deleted_at < v_cutoff;
  delete from lessons where deleted_at is not null and deleted_at < v_cutoff;
  delete from submodules where deleted_at is not null and deleted_at < v_cutoff;
  delete from modules where deleted_at is not null and deleted_at < v_cutoff;
  delete from course_attachments where deleted_at is not null and deleted_at < v_cutoff;
  delete from videos where deleted_at is not null and deleted_at < v_cutoff;
  delete from resources where deleted_at is not null and deleted_at < v_cutoff;
  delete from bundles where deleted_at is not null and deleted_at < v_cutoff;
  delete from coupons where deleted_at is not null and deleted_at < v_cutoff;
  delete from testimonials where deleted_at is not null and deleted_at < v_cutoff;
  delete from live_sessions where deleted_at is not null and deleted_at < v_cutoff;

  -- Courses purge last, and only if they were never enrolled in -- belt and
  -- suspenders alongside the ON DELETE RESTRICT FK from enrollments.course_id.
  delete from courses c
  where c.deleted_at is not null and c.deleted_at < v_cutoff
    and not exists (select 1 from enrollments e where e.course_id = c.id);
end;
$$;

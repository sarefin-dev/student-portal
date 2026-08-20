-- ============================================================================
-- 0016_admin_verification_resolution.sql
-- Phase 3 (FR-VER-6): resolves a pending_verifications row stuck in
-- 'manual_review' (amount mismatch, bank transfer with no parseable SMS, or
-- a timed-out no-match). match_pending_verification() cannot be reused for
-- this -- it exits immediately on any row that isn't still 'pending' (see
-- its own comment in 0007), so an admin's approve/reject needs its own
-- entry point that mirrors the same effect sequence (consume the
-- transaction if one exists, record the payment, complete the order,
-- auto-enroll, enqueue the confirmation email) rather than re-implementing
-- that financial logic in the application layer.
-- ============================================================================

create or replace function resolve_manual_verification(
  p_pending_verification_id uuid,
  p_approve boolean,
  p_admin_id uuid,
  p_rejection_reason text default null
)
returns text -- 'matched' | 'rejected'
language plpgsql security definer set search_path = public as $$
declare
  v_pv pending_verifications%rowtype;
  v_txn received_transactions%rowtype;
  v_item order_items%rowtype;
  v_payment_id uuid;
  v_txn_found boolean;
begin
  if not is_admin() then
    raise exception 'Forbidden: admin only';
  end if;

  select * into v_pv from pending_verifications where id = p_pending_verification_id for update;
  if not found then
    raise exception 'Pending verification not found';
  end if;
  if v_pv.status <> 'manual_review' then
    return v_pv.status;
  end if;

  if not p_approve then
    update pending_verifications
    set status = 'rejected', resolved_by = p_admin_id, resolved_at = now(),
        rejection_reason = coalesce(p_rejection_reason, 'Rejected by admin')
    where id = p_pending_verification_id;
    return 'rejected';
  end if;

  -- Consume a matching unconsumed transaction if one exists (the
  -- amount-mismatch case); bank-transfer approvals have none to consume.
  select * into v_txn from received_transactions
  where provider = case v_pv.method when 'bkash' then 'bkash' when 'nagad' then 'nagad' end
    and parsed_trx_id = v_pv.submitted_trx_id
    and consumed_by_pending_verification_id is null
  for update;

  v_txn_found := found;
  if v_txn_found then
    update received_transactions set consumed_by_pending_verification_id = p_pending_verification_id
    where id = v_txn.id;
  end if;

  insert into payments (order_id, kind, method, amount, trx_id, sender_msisdn, entered_by, pending_verification_id)
  values (v_pv.order_id, 'payment', v_pv.method, v_pv.submitted_amount, v_pv.submitted_trx_id,
          v_pv.submitted_sender_msisdn, p_admin_id, p_pending_verification_id)
  returning id into v_payment_id;

  update pending_verifications
  set status = 'matched',
      matched_transaction_id = case when v_txn_found then v_txn.id else matched_transaction_id end,
      resolved_by = p_admin_id, resolved_at = now()
  where id = p_pending_verification_id;

  if v_pv.installment_id is not null then
    update installments set status = 'paid', paid_payment_id = v_payment_id where id = v_pv.installment_id;
  else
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
    end loop;
  end if;

  insert into jobs (job_type, payload) values ('send_email', jsonb_build_object(
    'template', 'payment_verified', 'order_id', v_pv.order_id
  ));

  return 'matched';
end;
$$;

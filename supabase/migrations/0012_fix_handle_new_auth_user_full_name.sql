-- ============================================================================
-- 0012_fix_handle_new_auth_user_full_name.sql
-- Fix: handle_new_auth_user() (0001, re-pinned in 0010) always set
-- profiles.full_name to the user's email, ignoring the full_name passed at
-- signup via `auth.signUp({ options: { data: { full_name } } })`
-- (raw_user_meta_data). Every account's display name showed its email
-- instead of the name the user actually entered on the register form
-- (AUTH-01, FR-ACC-1). Falls back to email only when no full_name was
-- supplied (e.g. an admin-created instructor/admin account without one).
-- ============================================================================

create or replace function public.handle_new_auth_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', new.email, 'New user')
  );
  return new;
end;
$$;

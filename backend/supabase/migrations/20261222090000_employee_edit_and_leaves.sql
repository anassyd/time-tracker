-- Employee editing + leave / permission / excuse records (D-35).

-- ───────────────────────────── Edit an employee (admin) ─────────────────────────────
-- weekly_target_hours is not column-granted to `authenticated` (an employee must not change their own
-- target), so admins edit other profiles through this function, which re-checks the role.
create or replace function public.update_employee(
  p_id uuid,
  p_name text default null,
  p_weekly_target_hours numeric default null
)
returns public.profiles language plpgsql security definer set search_path = '' as $$
declare
  v_profile public.profiles;
begin
  if auth.uid() is null then
    raise exception using errcode = 'P0001', message = 'AUTH_REQUIRED', detail = 'Not signed in';
  end if;
  if not public.is_admin() then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN', detail = 'Admin only';
  end if;
  update public.profiles p
     set name = coalesce(nullif(btrim(p_name), ''), p.name),
         weekly_target_hours = coalesce(p_weekly_target_hours, p.weekly_target_hours)
   where p.id = p_id
  returning * into v_profile;
  if not found then
    raise exception using errcode = 'P0001', message = 'EMPLOYEE_NOT_FOUND', detail = 'Employee not found';
  end if;
  return v_profile;
end $$;

revoke execute on function public.update_employee(uuid, text, numeric) from public, anon;
grant execute on function public.update_employee(uuid, text, numeric) to authenticated;

-- ───────────────────────────── Leaves ─────────────────────────────
create type public.leave_type as enum ('vacation', 'sick', 'permission', 'excuse');

create table public.leaves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type public.leave_type not null,
  start_date date not null,
  end_date date not null,
  note text check (note is null or char_length(note) <= 500),
  created_by uuid references public.profiles (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint leaves_dates_check check (end_date >= start_date)
);
alter table public.leaves enable row level security;
create trigger leaves_set_updated_at before update on public.leaves
  for each row execute function public.set_updated_at();
create index leaves_user_id_start_date_idx on public.leaves (user_id, start_date);
create index leaves_start_date_end_date_idx on public.leaves (start_date, end_date);
create index leaves_created_by_idx on public.leaves (created_by);

revoke all on public.leaves from anon, authenticated;
grant select, delete on public.leaves to authenticated;
grant insert (user_id, type, start_date, end_date, note), update (type, start_date, end_date, note)
  on public.leaves to authenticated;

-- Employees can read their own leaves; only admins write.
create policy leaves_select_own_or_admin on public.leaves for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy leaves_insert_admin on public.leaves for insert to authenticated
  with check ((select public.is_admin()));
create policy leaves_update_admin on public.leaves for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy leaves_delete_admin on public.leaves for delete to authenticated
  using ((select public.is_admin()));

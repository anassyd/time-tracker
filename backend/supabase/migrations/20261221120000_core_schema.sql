-- Time Tracker core schema: tables, constraints, RLS, business functions, report, storage, auth hook.
-- Times are stored in UTC (timestamptz). Business days/weeks use public.app_timezone() (G-09).

-- ───────────────────────────── Types ─────────────────────────────
create type public.app_role as enum ('employee', 'admin');
create type public.entry_status as enum ('pending', 'approved', 'corrected');
create type public.shift_status as enum ('planned', 'cancelled');

-- ───────────────────────────── Config helpers ─────────────────────────────
-- Facility timezone, changeable in one place (G-09).
create or replace function public.app_timezone()
returns text language sql immutable set search_path = '' as $$ select 'Africa/Cairo'::text $$;

-- Grace period before a clock-in counts as late (G-02).
create or replace function public.late_grace_minutes()
returns integer language sql immutable set search_path = '' as $$ select 5 $$;

-- Overtime baseline when an entry has no linked shift (G-03).
create or replace function public.default_shift_minutes()
returns integer language sql immutable set search_path = '' as $$ select 480 $$;

-- Role from the custom JWT claim set by custom_access_token_hook.
create or replace function public.is_admin()
returns boolean language sql stable set search_path = '' as $$
  select coalesce((auth.jwt() ->> 'app_role') = 'admin', false)
$$;

create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ───────────────────────────── Tables ─────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 120),
  email text not null check (char_length(email) <= 254),
  role public.app_role not null default 'employee',
  weekly_target_hours numeric(5, 2) not null default 40 check (weekly_target_hours between 0 and 168),
  avatar_path text check (avatar_path is null or char_length(avatar_path) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.shifts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  planned_start timestamptz not null,
  planned_end timestamptz not null,
  location text not null check (char_length(btrim(location)) between 1 and 120),
  status public.shift_status not null default 'planned',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint shifts_planned_range_chk check (planned_end > planned_start),
  constraint shifts_max_length_chk check (planned_end - planned_start <= interval '24 hours')
);
alter table public.shifts enable row level security;
create index shifts_user_id_planned_start_idx on public.shifts (user_id, planned_start);
create index shifts_planned_start_idx on public.shifts (planned_start);
create trigger shifts_set_updated_at before update on public.shifts
  for each row execute function public.set_updated_at();

create table public.time_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  shift_id uuid references public.shifts (id) on delete set null,
  clock_in timestamptz not null default now(),
  clock_out timestamptz,
  status public.entry_status not null default 'pending',
  corrected_by uuid references public.profiles (id) on delete set null,
  correction_note text check (correction_note is null or char_length(correction_note) <= 500),
  -- Missing mandatory break minutes added at clock-out by break rules (G-04, extension column).
  auto_break_minutes integer not null default 0 check (auto_break_minutes >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint time_entries_clock_range_chk check (clock_out is null or clock_out > clock_in),
  constraint time_entries_correction_note_chk check (
    status <> 'corrected' or (correction_note is not null and char_length(btrim(correction_note)) > 0)
  )
);
alter table public.time_entries enable row level security;
-- Invariant: at most one open entry per user.
create unique index time_entries_one_open_per_user_idx on public.time_entries (user_id) where clock_out is null;
create index time_entries_user_id_clock_in_idx on public.time_entries (user_id, clock_in desc);
create index time_entries_clock_in_idx on public.time_entries (clock_in desc);
create index time_entries_status_idx on public.time_entries (status);
create index time_entries_shift_id_idx on public.time_entries (shift_id);
create index time_entries_corrected_by_idx on public.time_entries (corrected_by);
create trigger time_entries_set_updated_at before update on public.time_entries
  for each row execute function public.set_updated_at();

create table public.breaks (
  id uuid primary key default gen_random_uuid(),
  time_entry_id uuid not null references public.time_entries (id) on delete cascade,
  start_at timestamptz not null default now(),
  end_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint breaks_range_chk check (end_at is null or end_at >= start_at)
);
alter table public.breaks enable row level security;
-- Invariant: at most one running break per entry.
create unique index breaks_one_running_per_entry_idx on public.breaks (time_entry_id) where end_at is null;
create index breaks_time_entry_id_idx on public.breaks (time_entry_id);
create trigger breaks_set_updated_at before update on public.breaks
  for each row execute function public.set_updated_at();

create table public.break_rules (
  id uuid primary key default gen_random_uuid(),
  min_work_minutes integer not null unique check (min_work_minutes > 0 and min_work_minutes <= 1440),
  required_break_minutes integer not null check (required_break_minutes > 0 and required_break_minutes <= 240),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.break_rules enable row level security;
create trigger break_rules_set_updated_at before update on public.break_rules
  for each row execute function public.set_updated_at();

-- Reference data: 30 min after 6 h, 45 min after 9 h.
insert into public.break_rules (min_work_minutes, required_break_minutes) values (360, 30), (540, 45);

-- ───────────────────────────── Grants (deny by default) ─────────────────────────────
revoke all on public.profiles, public.shifts, public.time_entries, public.breaks, public.break_rules from anon, authenticated;
grant select on public.profiles, public.shifts, public.time_entries, public.breaks, public.break_rules to authenticated;
grant update (name, avatar_path) on public.profiles to authenticated;
grant insert (user_id, planned_start, planned_end, location), update (planned_start, planned_end, location, status, user_id)
  on public.shifts to authenticated;

-- ───────────────────────────── RLS policies ─────────────────────────────
create policy profiles_select_own_or_admin on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy shifts_select_own_or_admin on public.shifts for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy shifts_insert_admin on public.shifts for insert to authenticated
  with check ((select public.is_admin()));
create policy shifts_update_admin on public.shifts for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy time_entries_select_own_or_admin on public.time_entries for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy breaks_select_own_or_admin on public.breaks for select to authenticated
  using (
    (select public.is_admin())
    or exists (select 1 from public.time_entries t where t.id = time_entry_id and t.user_id = (select auth.uid()))
  );

create policy break_rules_select_authenticated on public.break_rules for select to authenticated using (true);

-- ───────────────────────────── New user → profile (role always employee) ─────────────────────────────
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, email, role)
  values (
    new.id,
    coalesce(nullif(btrim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    new.email,
    'employee'
  );
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────────── Custom Access Token Hook → app_role claim ─────────────────────────────
create or replace function public.custom_access_token_hook(event jsonb)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_role public.app_role;
  v_claims jsonb := event -> 'claims';
begin
  select p.role into v_role from public.profiles p where p.id = (event ->> 'user_id')::uuid;
  if v_role is not null then
    v_claims := jsonb_set(v_claims, '{app_role}', to_jsonb(v_role::text));
  end if;
  return jsonb_set(event, '{claims}', v_claims);
end $$;
grant usage on schema public to supabase_auth_admin;
grant execute on function public.custom_access_token_hook(jsonb) to supabase_auth_admin;
revoke execute on function public.custom_access_token_hook(jsonb) from public, anon, authenticated;
grant select on public.profiles to supabase_auth_admin;
create policy profiles_select_auth_admin on public.profiles for select to supabase_auth_admin using (true);

-- ───────────────────────────── Business functions ─────────────────────────────
-- Break minutes (closed breaks + running break up to p_until) of one entry.
create or replace function public.entry_break_minutes(p_entry_id uuid, p_until timestamptz)
returns integer language sql stable set search_path = '' as $$
  select coalesce(floor(sum(extract(epoch from (coalesce(b.end_at, p_until) - b.start_at))) / 60), 0)::integer
  from public.breaks b
  where b.time_entry_id = p_entry_id and b.start_at <= p_until
$$;

-- Missing mandatory break minutes for an entry closed at p_clock_out (G-04).
create or replace function public.compute_auto_break_minutes(p_entry_id uuid, p_clock_in timestamptz, p_clock_out timestamptz)
returns integer language plpgsql stable set search_path = '' as $$
declare
  v_taken integer := public.entry_break_minutes(p_entry_id, p_clock_out);
  v_worked integer := greatest(floor(extract(epoch from (p_clock_out - p_clock_in)) / 60)::integer - v_taken, 0);
  v_required integer;
begin
  select r.required_break_minutes into v_required
  from public.break_rules r
  where r.min_work_minutes <= v_worked
  order by r.min_work_minutes desc
  limit 1;
  return greatest(coalesce(v_required, 0) - v_taken, 0);
end $$;

create or replace function public.clock_in()
returns public.time_entries language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_tz text := public.app_timezone();
  v_shift_id uuid;
  v_entry public.time_entries;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'AUTH_REQUIRED', detail = 'Not signed in';
  end if;
  if exists (select 1 from public.time_entries t where t.user_id = v_uid and t.clock_out is null) then
    raise exception using errcode = 'P0001', message = 'ENTRY_ALREADY_OPEN', detail = 'You are already clocked in';
  end if;

  -- Link today's planned shift with the nearest planned_start (G-05).
  select s.id into v_shift_id
  from public.shifts s
  where s.user_id = v_uid
    and s.status = 'planned'
    and (s.planned_start at time zone v_tz)::date = (now() at time zone v_tz)::date
  order by abs(extract(epoch from (s.planned_start - now())))
  limit 1;

  begin
    insert into public.time_entries (user_id, shift_id, clock_in)
    values (v_uid, v_shift_id, now())
    returning * into v_entry;
  exception when unique_violation then
    raise exception using errcode = 'P0001', message = 'ENTRY_ALREADY_OPEN', detail = 'You are already clocked in';
  end;
  return v_entry;
end $$;

create or replace function public.clock_out()
returns public.time_entries language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz := now();
  v_entry public.time_entries;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'AUTH_REQUIRED', detail = 'Not signed in';
  end if;
  select * into v_entry from public.time_entries t
  where t.user_id = v_uid and t.clock_out is null
  for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'NO_OPEN_ENTRY', detail = 'You are not clocked in';
  end if;

  update public.breaks set end_at = v_now where time_entry_id = v_entry.id and end_at is null;

  update public.time_entries
  set clock_out = v_now,
      auto_break_minutes = public.compute_auto_break_minutes(v_entry.id, v_entry.clock_in, v_now)
  where id = v_entry.id
  returning * into v_entry;
  return v_entry;
end $$;

create or replace function public.start_break(p_entry_id uuid)
returns public.breaks language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.time_entries;
  v_break public.breaks;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'AUTH_REQUIRED', detail = 'Not signed in';
  end if;
  select * into v_entry from public.time_entries t where t.id = p_entry_id and t.user_id = v_uid for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ENTRY_NOT_FOUND', detail = 'Time entry not found';
  end if;
  if v_entry.clock_out is not null then
    raise exception using errcode = 'P0001', message = 'ENTRY_NOT_OPEN', detail = 'This time entry is already closed';
  end if;
  if exists (select 1 from public.breaks b where b.time_entry_id = p_entry_id and b.end_at is null) then
    raise exception using errcode = 'P0001', message = 'BREAK_ALREADY_RUNNING', detail = 'A break is already running';
  end if;
  begin
    insert into public.breaks (time_entry_id, start_at) values (p_entry_id, now()) returning * into v_break;
  exception when unique_violation then
    raise exception using errcode = 'P0001', message = 'BREAK_ALREADY_RUNNING', detail = 'A break is already running';
  end;
  return v_break;
end $$;

create or replace function public.end_break(p_break_id uuid)
returns public.breaks language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_break public.breaks;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'AUTH_REQUIRED', detail = 'Not signed in';
  end if;
  select b.* into v_break
  from public.breaks b
  join public.time_entries t on t.id = b.time_entry_id
  where b.id = p_break_id and t.user_id = v_uid
  for update of b;
  if not found then
    raise exception using errcode = 'P0001', message = 'BREAK_NOT_FOUND', detail = 'Break not found';
  end if;
  if v_break.end_at is not null then
    raise exception using errcode = 'P0001', message = 'BREAK_NOT_RUNNING', detail = 'This break has already ended';
  end if;
  update public.breaks set end_at = now() where id = p_break_id returning * into v_break;
  return v_break;
end $$;

-- Admin correction with mandatory note (G-07). Null arguments keep the current value.
create or replace function public.correct_entry(
  p_entry_id uuid,
  p_note text,
  p_clock_in timestamptz default null,
  p_clock_out timestamptz default null
)
returns public.time_entries language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_entry public.time_entries;
  v_in timestamptz;
  v_out timestamptz;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'AUTH_REQUIRED', detail = 'Not signed in';
  end if;
  if not public.is_admin() then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN', detail = 'Admin only';
  end if;
  if p_note is null or char_length(btrim(p_note)) = 0 then
    raise exception using errcode = 'P0001', message = 'CORRECTION_NOTE_REQUIRED', detail = 'A correction note is required';
  end if;
  select * into v_entry from public.time_entries t where t.id = p_entry_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ENTRY_NOT_FOUND', detail = 'Time entry not found';
  end if;

  v_in := coalesce(p_clock_in, v_entry.clock_in);
  v_out := coalesce(p_clock_out, v_entry.clock_out);
  if v_in > now() or (v_out is not null and (v_out <= v_in or v_out > now())) then
    raise exception using errcode = 'P0001', message = 'INVALID_TIME_RANGE', detail = 'Clock-out must be after clock-in and not in the future';
  end if;

  -- Clamp breaks into [v_in, v_out] in one statement (UPDATE sees old values, so the CHECK holds);
  -- a running break is stopped at the new clock-out.
  update public.breaks b
  set end_at = x.new_end,
      start_at = least(greatest(b.start_at, v_in), coalesce(x.new_end, greatest(b.start_at, v_in)))
  from (
    select b2.id,
           case when b2.end_at is null and v_out is null then null
                else greatest(least(coalesce(b2.end_at, v_out), coalesce(v_out, b2.end_at)), v_in) end as new_end
    from public.breaks b2
    where b2.time_entry_id = v_entry.id
  ) x
  where b.id = x.id;

  update public.time_entries
  set clock_in = v_in,
      clock_out = v_out,
      status = 'corrected',
      corrected_by = v_uid,
      correction_note = btrim(p_note),
      auto_break_minutes = case when v_out is null then 0
                                else public.compute_auto_break_minutes(v_entry.id, v_in, v_out) end
  where id = v_entry.id
  returning * into v_entry;
  return v_entry;
end $$;

create or replace function public.approve_entry(p_entry_id uuid)
returns public.time_entries language plpgsql security definer set search_path = '' as $$
declare
  v_entry public.time_entries;
begin
  if auth.uid() is null then
    raise exception using errcode = 'P0001', message = 'AUTH_REQUIRED', detail = 'Not signed in';
  end if;
  if not public.is_admin() then
    raise exception using errcode = 'P0001', message = 'FORBIDDEN', detail = 'Admin only';
  end if;
  select * into v_entry from public.time_entries t where t.id = p_entry_id for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ENTRY_NOT_FOUND', detail = 'Time entry not found';
  end if;
  if v_entry.clock_out is null then
    raise exception using errcode = 'P0001', message = 'ENTRY_NOT_CLOSED', detail = 'Only closed entries can be approved';
  end if;
  if v_entry.status = 'approved' then
    raise exception using errcode = 'P0001', message = 'ENTRY_ALREADY_APPROVED', detail = 'This entry is already approved';
  end if;
  update public.time_entries set status = 'approved' where id = p_entry_id returning * into v_entry;
  return v_entry;
end $$;

-- ───────────────────────────── Read model: entries with computed minutes ─────────────────────────────
-- security_invoker: the caller's RLS applies.
create or replace view public.time_entry_details with (security_invoker = true) as
select
  t.id,
  t.user_id,
  p.name as employee_name,
  t.shift_id,
  s.planned_start as shift_planned_start,
  s.planned_end as shift_planned_end,
  s.location as shift_location,
  t.clock_in,
  t.clock_out,
  t.status,
  t.corrected_by,
  cb.name as corrected_by_name,
  t.correction_note,
  t.auto_break_minutes,
  t.created_at,
  t.updated_at,
  (t.clock_in at time zone public.app_timezone())::date as work_date,
  m.break_minutes,
  m.worked_minutes,
  greatest(
    m.worked_minutes - coalesce(
      floor(extract(epoch from (s.planned_end - s.planned_start)) / 60)::integer,
      public.default_shift_minutes()
    ),
    0
  ) as overtime_minutes,
  case when s.id is null then 0
       else greatest(floor(extract(epoch from (t.clock_in - s.planned_start)) / 60)::integer, 0) end as late_minutes,
  (s.id is not null and t.clock_in > s.planned_start + make_interval(mins => public.late_grace_minutes())) as is_late,
  exists (select 1 from public.breaks rb where rb.time_entry_id = t.id and rb.end_at is null) as is_on_break
from public.time_entries t
join public.profiles p on p.id = t.user_id
left join public.profiles cb on cb.id = t.corrected_by
left join public.shifts s on s.id = t.shift_id
cross join lateral (
  select
    public.entry_break_minutes(t.id, coalesce(t.clock_out, now())) + t.auto_break_minutes as break_minutes,
    greatest(
      floor(extract(epoch from (coalesce(t.clock_out, now()) - t.clock_in)) / 60)::integer
        - public.entry_break_minutes(t.id, coalesce(t.clock_out, now())) - t.auto_break_minutes,
      0
    ) as worked_minutes
) m;

revoke all on public.time_entry_details from anon, authenticated;
grant select on public.time_entry_details to authenticated;

-- ───────────────────────────── Report: hours per day / week / month ─────────────────────────────
-- security invoker: RLS decides which rows a caller sees (route is admin-only).
create or replace function public.report_summary(
  p_from date,
  p_to date,
  p_group text default 'day',
  p_user_id uuid default null
)
returns table (
  period_start date,
  user_id uuid,
  employee_name text,
  weekly_target_hours numeric,
  entries integer,
  worked_minutes integer,
  overtime_minutes integer,
  late_arrivals integer
)
language plpgsql stable set search_path = '' as $$
begin
  if p_group not in ('day', 'week', 'month') then
    raise exception using errcode = 'P0001', message = 'INVALID_GROUP', detail = 'group must be day, week or month';
  end if;
  if p_to < p_from or p_to - p_from > 400 then
    raise exception using errcode = 'P0001', message = 'INVALID_TIME_RANGE', detail = 'Invalid date range';
  end if;
  return query
  select
    date_trunc(p_group, d.work_date::timestamp)::date as period_start,
    d.user_id,
    d.employee_name,
    pr.weekly_target_hours,
    count(*)::integer,
    sum(d.worked_minutes)::integer,
    sum(d.overtime_minutes)::integer,
    count(*) filter (where d.is_late)::integer
  from public.time_entry_details d
  join public.profiles pr on pr.id = d.user_id
  where d.work_date between p_from and p_to
    and (p_user_id is null or d.user_id = p_user_id)
  group by 1, d.user_id, d.employee_name, pr.weekly_target_hours
  order by 1, d.employee_name;
end $$;

-- ───────────────────────────── Function privileges ─────────────────────────────
revoke execute on function
  public.clock_in(), public.clock_out(), public.start_break(uuid), public.end_break(uuid),
  public.correct_entry(uuid, text, timestamptz, timestamptz), public.approve_entry(uuid),
  public.report_summary(date, date, text, uuid),
  public.entry_break_minutes(uuid, timestamptz), public.compute_auto_break_minutes(uuid, timestamptz, timestamptz)
from public, anon;
grant execute on function
  public.clock_in(), public.clock_out(), public.start_break(uuid), public.end_break(uuid),
  public.correct_entry(uuid, text, timestamptz, timestamptz), public.approve_entry(uuid),
  public.report_summary(date, date, text, uuid),
  public.entry_break_minutes(uuid, timestamptz), public.compute_auto_break_minutes(uuid, timestamptz, timestamptz)
to authenticated;
revoke execute on function public.is_admin(), public.app_timezone(), public.late_grace_minutes(), public.default_shift_minutes() from anon;

-- ───────────────────────────── Storage: private buckets (G-11) ─────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('exports', 'exports', false, 10485760, array['text/csv'])
on conflict (id) do nothing;

-- Avatars: each user owns the folder named after their id; admins can read all.
create policy avatars_select_own_or_admin on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_admin())));
create policy avatars_insert_own on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_update_own on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy avatars_delete_own on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Exports: admins only.
create policy exports_select_admin on storage.objects for select to authenticated
  using (bucket_id = 'exports' and (select public.is_admin()));
create policy exports_insert_admin on storage.objects for insert to authenticated
  with check (bucket_id = 'exports' and (select public.is_admin()));

-- ───────────────────────────── Realtime (bonus: live "who is clocked in" board) ─────────────────────────────
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.time_entries, public.breaks;
  end if;
end $$;

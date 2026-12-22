/**
 * Demo seed (D-15). Uses the service-role key: users must be created through the Auth admin API,
 * and demo history (closed entries, corrections) can only be inserted by bypassing RLS.
 * Idempotent: removes every *@demo.local user first (cascade deletes their data).
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { addDays, dateInTz, zonedTimeToUtc } from '../src/lib/time.js';

const env = z
  .object({ SUPABASE_URL: z.url(), SUPABASE_SERVICE_ROLE_KEY: z.string().min(1) })
  .parse(process.env);

// Service role: seed only (creates Auth users, writes history rows that RLS forbids clients to write).
const admin: SupabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const PASSWORD = 'Demo@12345';
const DEMO_DOMAIN = '@demo.local';

interface Account {
  email: string;
  name: string;
  role: 'employee' | 'admin';
  weeklyTargetHours: number;
  location: string;
  startHour: number;
}

const ACCOUNTS: Account[] = [
  { email: 'admin@demo.local', name: 'Mona Adel', role: 'admin', weeklyTargetHours: 40, location: 'Main Branch', startHour: 9 },
  { email: 'manager@demo.local', name: 'Karim Fathy', role: 'admin', weeklyTargetHours: 40, location: 'Main Branch', startHour: 9 },
  { email: 'employee@demo.local', name: 'Ahmed Hassan', role: 'employee', weeklyTargetHours: 40, location: 'Main Branch', startHour: 9 },
  { email: 'sara.ali@demo.local', name: 'Sara Ali', role: 'employee', weeklyTargetHours: 40, location: 'Downtown Store', startHour: 10 },
  { email: 'omar.khaled@demo.local', name: 'Omar Khaled', role: 'employee', weeklyTargetHours: 40, location: 'Warehouse', startHour: 8 },
  { email: 'nour.ibrahim@demo.local', name: 'Nour Ibrahim', role: 'employee', weeklyTargetHours: 32, location: 'Downtown Store', startHour: 10 },
  { email: 'youssef.mahmoud@demo.local', name: 'Youssef Mahmoud', role: 'employee', weeklyTargetHours: 40, location: 'Warehouse', startHour: 9 },
  { email: 'laila.samir@demo.local', name: 'Laila Samir', role: 'employee', weeklyTargetHours: 40, location: 'Main Branch', startHour: 9 },
];

const CORRECTION_NOTES = [
  'Forgot to clock out — fixed per manager',
  'Clock-in adjusted: badge reader was down at the entrance',
  'Phone battery died, times confirmed by shift lead',
];

/** Deterministic PRNG (mulberry32). */
function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = prng(20261221);
const between = (min: number, max: number): number => Math.floor(min + rand() * (max - min + 1));
const MIN = 60_000;

function isWorkday(date: string): boolean {
  const dow = new Date(`${date}T12:00:00Z`).getUTCDay();
  return dow >= 0 && dow <= 4; // Sunday–Thursday
}

function fail(step: string, error: unknown): never {
  const message = error instanceof Error ? error.message : JSON.stringify(error);
  throw new Error(`${step}: ${message}`);
}

async function deleteDemoUsers(): Promise<number> {
  let deleted = 0;
  for (let page = 1; page < 50; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) fail('listUsers', error);
    const demo = data.users.filter((u) => u.email?.endsWith(DEMO_DOMAIN));
    for (const user of demo) {
      const { error: delError } = await admin.auth.admin.deleteUser(user.id);
      if (delError) fail(`deleteUser ${user.email ?? user.id}`, delError);
      deleted += 1;
    }
    if (data.users.length < 1000) break;
  }
  return deleted;
}

/** Same rule as public.compute_auto_break_minutes (G-04). */
function autoBreakMinutes(totalMinutes: number, takenMinutes: number): number {
  const worked = totalMinutes - takenMinutes;
  const required = worked >= 540 ? 45 : worked >= 360 ? 30 : 0;
  return Math.max(required - takenMinutes, 0);
}

interface ShiftPlan {
  userId: string;
  start: Date;
  end: Date;
  location: string;
}

async function main(): Promise<void> {
  const removed = await deleteDemoUsers();

  const ids = new Map<string, string>();
  for (const account of ACCOUNTS) {
    const { data, error } = await admin.auth.admin.createUser({
      email: account.email,
      password: PASSWORD,
      email_confirm: true,
      user_metadata: { name: account.name },
    });
    if (error) fail(`createUser ${account.email}`, error);
    ids.set(account.email, data.user.id);
    const { error: profileError } = await admin
      .from('profiles')
      .update({ role: account.role, weekly_target_hours: account.weeklyTargetHours, name: account.name })
      .eq('id', data.user.id);
    if (profileError) fail(`profile ${account.email}`, profileError);
  }
  const adminId = ids.get('admin@demo.local') ?? fail('admin id', 'missing');

  const today = dateInTz();
  const now = Date.now();
  const todayStart = zonedTimeToUtc(today).getTime();
  const employees = ACCOUNTS.filter((a) => a.role === 'employee');

  // Shifts: 2 past weeks + today + next 13 days (workdays; today always, so the demo can clock in).
  const plans: ShiftPlan[] = [];
  for (const emp of employees) {
    const userId = ids.get(emp.email) ?? fail('employee id', emp.email);
    for (let offset = -14; offset <= 13; offset += 1) {
      const date = addDays(today, offset);
      if (!isWorkday(date) && offset !== 0) continue;
      // The demo employee's shift today starts at the current hour, so a clock-in while recording
      // the demo shows a realistic lateness (minutes, not hours) next to the planned shift.
      const start =
        offset === 0 && emp.email === 'employee@demo.local'
          ? new Date(Math.floor(now / (60 * MIN)) * 60 * MIN)
          : zonedTimeToUtc(date, emp.startHour, 0);
      plans.push({ userId, start, end: new Date(start.getTime() + 8 * 60 * MIN), location: emp.location });
    }
  }
  const { data: shiftRows, error: shiftError } = await admin
    .from('shifts')
    .insert(
      plans.map((p) => ({
        user_id: p.userId,
        planned_start: p.start.toISOString(),
        planned_end: p.end.toISOString(),
        location: p.location,
      })),
    )
    .select('id, user_id, planned_start');
  if (shiftError) fail('insert shifts', shiftError);
  const shiftIds = new Map<string, string>();
  for (const row of z.array(z.object({ id: z.string(), user_id: z.string(), planned_start: z.string() })).parse(shiftRows)) {
    shiftIds.set(`${row.user_id}|${new Date(row.planned_start).toISOString()}`, row.id);
  }

  // Past entries (closed) with breaks, late arrivals, overtime, approvals and corrections.
  interface EntryPlan {
    row: Record<string, unknown>;
    breaks: Array<{ start: Date; end: Date | null }>;
  }
  const entryPlans: EntryPlan[] = [];
  let late = 0;
  let overtime = 0;
  for (const plan of plans) {
    const startMs = plan.start.getTime();
    const shiftId = shiftIds.get(`${plan.userId}|${plan.start.toISOString()}`) ?? null;
    if (plan.start.getTime() >= todayStart) continue; // past days only (today is handled below)
    if (rand() < 0.07) continue; // occasional absence

    const isLate = rand() < 0.2;
    const clockIn = new Date(startMs + (isLate ? between(6, 25) : between(-10, 4)) * MIN);
    const hasOvertime = rand() < 0.25;
    const clockOut = new Date(plan.end.getTime() + (hasOvertime ? between(30, 120) : between(-5, 10)) * MIN);
    if (isLate) late += 1;
    if (hasOvertime) overtime += 1;

    const lunchStart = new Date(startMs + (4 * 60 + between(-30, 30)) * MIN);
    const lunchMinutes = between(30, 45);
    const lunchEnd = new Date(lunchStart.getTime() + lunchMinutes * MIN);
    const total = Math.floor((clockOut.getTime() - clockIn.getTime()) / MIN);

    const roll = rand();
    const status = roll < 0.3 ? 'approved' : roll < 0.4 ? 'corrected' : 'pending';
    entryPlans.push({
      row: {
        user_id: plan.userId,
        shift_id: shiftId,
        clock_in: clockIn.toISOString(),
        clock_out: clockOut.toISOString(),
        status,
        corrected_by: status === 'corrected' ? adminId : null,
        correction_note: status === 'corrected' ? CORRECTION_NOTES[between(0, CORRECTION_NOTES.length - 1)] : null,
        auto_break_minutes: autoBreakMinutes(total, lunchMinutes),
      },
      breaks: [{ start: lunchStart, end: lunchEnd }],
    });
  }

  // Live demo state: Sara and Omar are clocked in today (Omar on a break); Ahmed has no open entry.
  // Only inside a plausible working window (15 min after the shift start .. 10 h later): seeding at night
  // would otherwise produce a 3 AM clock-in or a 15-hour open entry. Re-run the seed during the day.
  let skippedLive = 0;
  for (const email of ['sara.ali@demo.local', 'omar.khaled@demo.local']) {
    const emp = employees.find((e) => e.email === email) ?? fail('live employee', email);
    const userId = ids.get(email) ?? fail('live id', email);
    const start = zonedTimeToUtc(today, emp.startHour, 0);
    if (now < start.getTime() + 15 * MIN || now > start.getTime() + 10 * 60 * MIN) {
      skippedLive += 1;
      continue;
    }
    const clockIn = new Date(start.getTime() + between(-5, 3) * MIN);
    const onBreak = email === 'omar.khaled@demo.local';
    entryPlans.push({
      row: {
        user_id: userId,
        shift_id: shiftIds.get(`${userId}|${start.toISOString()}`) ?? null,
        clock_in: clockIn.toISOString(),
        clock_out: null,
        status: 'pending',
        corrected_by: null,
        correction_note: null,
        auto_break_minutes: 0,
      },
      breaks: onBreak ? [{ start: new Date(now - 10 * MIN), end: null }] : [],
    });
  }

  const { data: entryRows, error: entryError } = await admin
    .from('time_entries')
    .insert(entryPlans.map((p) => p.row))
    .select('id, user_id, clock_in');
  if (entryError) fail('insert time_entries', entryError);
  const entryIds = new Map<string, string>();
  for (const row of z.array(z.object({ id: z.string(), user_id: z.string(), clock_in: z.string() })).parse(entryRows)) {
    entryIds.set(`${row.user_id}|${new Date(row.clock_in).toISOString()}`, row.id);
  }

  const breakRows = entryPlans.flatMap((p) => {
    const entryId = entryIds.get(`${String(p.row['user_id'])}|${String(p.row['clock_in'])}`);
    if (!entryId) fail('entry id lookup', p.row['clock_in']);
    return p.breaks.map((b) => ({
      time_entry_id: entryId,
      start_at: b.start.toISOString(),
      end_at: b.end ? b.end.toISOString() : null,
    }));
  });
  const { error: breakError } = await admin.from('breaks').insert(breakRows);
  if (breakError) fail('insert breaks', breakError);

  process.stdout.write(
    [
      `Seed complete (removed ${removed} previous demo users).`,
      `  users: ${ACCOUNTS.length} (${employees.length} employees, 2 admins) — password ${PASSWORD}`,
      `  shifts: ${plans.length}, time entries: ${entryPlans.length} (late: ${late}, overtime: ${overtime}), breaks: ${breakRows.length}`,
      '  admin: admin@demo.local · manager: manager@demo.local · employee: employee@demo.local',
      skippedLive > 0
        ? '  note: outside working hours, so nobody is clocked in right now — re-run the seed during the day for the live board.'
        : '  live: Sara Ali and Omar Khaled are clocked in (Omar on a break).',
      '',
    ].join('\n'),
  );
}

main().catch((error: unknown) => {
  process.stderr.write(`Seed failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});

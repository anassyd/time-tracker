/**
 * API smoke test against the local Supabase stack (app.inject, no network listener).
 * Creates a throwaway employee and removes it (and any export objects) at the end.
 */
import { randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import { buildApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';
import { addDays, dateInTz } from '../src/lib/time.js';

const config = loadConfig();
if (!config.SUPABASE_SERVICE_ROLE_KEY) throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for the smoke test');
// Service role: Auth admin (create/delete the throwaway user) and cleanup of export objects only.
const service = createClient(config.SUPABASE_URL, config.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

let failures = 0;
function check(name: string, ok: boolean, info?: unknown): void {
  if (ok) process.stdout.write(`PASS  ${name}\n`);
  else {
    failures += 1;
    process.stdout.write(`FAIL  ${name}${info === undefined ? '' : ` -> ${JSON.stringify(info)}`}\n`);
  }
}

type Json = Record<string, unknown>;
const asJson = (body: string): Json => {
  try {
    return JSON.parse(body) as Json;
  } catch {
    return {};
  }
};

async function main(): Promise<void> {
  const app = await buildApp({ config, logger: false });
  const email = `smoke.${randomBytes(4).toString('hex')}@demo.local`;
  const password = `Smoke-${randomBytes(6).toString('hex')}`;
  let userId: string | null = null;
  const exportPaths: string[] = [];

  try {
    const created = await service.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name: 'Smoke Test' },
    });
    if (created.error) throw new Error(`createUser: ${created.error.message}`);
    userId = created.data.user.id;

    const call = async (
      method: 'GET' | 'POST' | 'PATCH' | 'PUT',
      url: string,
      token?: string,
      payload?: Json,
    ): Promise<{ status: number; body: Json; raw: string; headers: Record<string, unknown> }> => {
      const res = await app.inject({
        method,
        url,
        headers: token ? { authorization: `Bearer ${token}` } : {},
        ...(payload ? { payload } : {}),
      });
      return { status: res.statusCode, body: asJson(res.body), raw: res.body, headers: res.headers };
    };

    const health = await call('GET', '/health');
    check('GET /health 200', health.status === 200, health.body);

    const badLogin = await call('POST', '/auth/login', undefined, { email, password: 'wrong-password' });
    check('login wrong password -> 401 AUTH_INVALID_CREDENTIALS', badLogin.status === 401 && badLogin.body['code'] === 'AUTH_INVALID_CREDENTIALS', badLogin.body);

    const badRegister = await call('POST', '/auth/register', undefined, { name: 'X', email, password: 'Password1', role: 'admin' });
    check('register with role -> 400 VALIDATION_ERROR', badRegister.status === 400 && badRegister.body['code'] === 'VALIDATION_ERROR', badRegister.body);

    const login = await call('POST', '/auth/login', undefined, { email, password });
    const token = typeof login.body['accessToken'] === 'string' ? login.body['accessToken'] : '';
    check('employee login 200', login.status === 200 && token.length > 0, login.body);

    const me = await call('GET', '/auth/me', token);
    check('GET /auth/me role employee', me.status === 200 && me.body['role'] === 'employee' && me.body['email'] === email, me.body);

    const forgot = await call('POST', '/auth/forgot-password', undefined, { email });
    check('forgot-password 202', forgot.status === 202, forgot.body);

    const shifts = await call('GET', '/shifts/my', token);
    check('GET /shifts/my 200', shifts.status === 200 && Array.isArray(shifts.body['items']), shifts.body);

    const rules = await call('GET', '/break-rules', token);
    check('GET /break-rules 2 rules', rules.status === 200 && Array.isArray(rules.body['items']) && rules.body['items'].length === 2, rules.body);

    const clockIn = await call('POST', '/time-entries/clock-in', token);
    const entryId = typeof clockIn.body['id'] === 'string' ? clockIn.body['id'] : '';
    check('clock-in 201', clockIn.status === 201 && entryId.length > 0 && clockIn.body['clockOut'] === null, clockIn.body);

    const clockIn2 = await call('POST', '/time-entries/clock-in', token);
    check('second clock-in -> 409 ENTRY_ALREADY_OPEN', clockIn2.status === 409 && clockIn2.body['code'] === 'ENTRY_ALREADY_OPEN', clockIn2.body);

    const spoof = await call('POST', '/time-entries/clock-in', token, { clockIn: '2020-01-01T00:00:00Z' });
    check('clock-in with timestamp body -> 400', spoof.status === 400, spoof.body);

    const brk = await call('POST', `/time-entries/${entryId}/breaks`, token);
    const breakId = typeof brk.body['id'] === 'string' ? brk.body['id'] : '';
    check('start break 201', brk.status === 201 && breakId.length > 0 && brk.body['endAt'] === null, brk.body);

    const brk2 = await call('POST', `/time-entries/${entryId}/breaks`, token);
    check('second break -> 409 BREAK_ALREADY_RUNNING', brk2.status === 409 && brk2.body['code'] === 'BREAK_ALREADY_RUNNING', brk2.body);

    const endBrk = await call('PATCH', `/breaks/${breakId}/end`, token);
    check('end break 200', endBrk.status === 200 && typeof endBrk.body['endAt'] === 'string', endBrk.body);

    const endBrk2 = await call('PATCH', `/breaks/${breakId}/end`, token);
    check('end break again -> 409 BREAK_NOT_RUNNING', endBrk2.status === 409 && endBrk2.body['code'] === 'BREAK_NOT_RUNNING', endBrk2.body);

    const clockOut = await call('POST', '/time-entries/clock-out', token);
    check('clock-out 200', clockOut.status === 200 && typeof clockOut.body['clockOut'] === 'string' && Array.isArray(clockOut.body['breaks']) && clockOut.body['breaks'].length === 1, clockOut.body);

    const clockOut2 = await call('POST', '/time-entries/clock-out', token);
    check('second clock-out -> 409 NO_OPEN_ENTRY', clockOut2.status === 409 && clockOut2.body['code'] === 'NO_OPEN_ENTRY', clockOut2.body);

    const mine = await call('GET', '/time-entries/my?pageSize=5', token);
    check('GET /time-entries/my has 1 own entry', mine.status === 200 && mine.body['total'] === 1, mine.body);

    const forbidden = await call('GET', '/time-entries', token);
    check('employee GET /time-entries -> 403', forbidden.status === 403 && forbidden.body['code'] === 'FORBIDDEN', forbidden.body);

    const noToken = await call('GET', '/time-entries/my');
    check('no token -> 401', noToken.status === 401 && noToken.body['error'] === 'Unauthorized', noToken.body);

    const badToken = await call('GET', '/auth/me', 'not-a-jwt');
    check('invalid token -> 401', badToken.status === 401, badToken.body);

    const adminLogin = await call('POST', '/auth/login', undefined, { email: 'admin@demo.local', password: 'Demo@12345' });
    const adminToken = typeof adminLogin.body['accessToken'] === 'string' ? adminLogin.body['accessToken'] : '';
    check('admin login 200 (seeded)', adminLogin.status === 200 && adminToken.length > 0, adminLogin.body);

    const list = await call('GET', `/time-entries?userId=${userId}`, adminToken);
    const items = Array.isArray(list.body['items']) ? (list.body['items'] as Json[]) : [];
    check('admin GET /time-entries?userId finds entry', list.status === 200 && items.some((i) => i['id'] === entryId), list.body);

    const all = await call('GET', '/time-entries?pageSize=100&status=pending', adminToken);
    check('admin GET /time-entries (seeded data)', all.status === 200 && Number(all.body['total']) > 1, { total: all.body['total'] });

    const noNote = await call('PATCH', `/time-entries/${entryId}`, adminToken, { clockIn: new Date(Date.now() - 3_600_000).toISOString() });
    check('correct without note -> 400', noNote.status === 400 && noNote.body['code'] === 'VALIDATION_ERROR', noNote.body);

    const corrected = await call('PATCH', `/time-entries/${entryId}`, adminToken, {
      clockIn: new Date(Date.now() - 3_600_000).toISOString(),
      correctionNote: 'Smoke test correction',
    });
    check('correct with note -> corrected', corrected.status === 200 && corrected.body['status'] === 'corrected' && typeof corrected.body['correctedBy'] === 'string', corrected.body);

    const approved = await call('PATCH', `/time-entries/${entryId}/approve`, adminToken);
    check('approve -> approved', approved.status === 200 && approved.body['status'] === 'approved', approved.body);

    const approved2 = await call('PATCH', `/time-entries/${entryId}/approve`, adminToken);
    check('approve again -> 409 ENTRY_ALREADY_APPROVED', approved2.status === 409 && approved2.body['code'] === 'ENTRY_ALREADY_APPROVED', approved2.body);

    const missing = await call('PATCH', '/time-entries/00000000-0000-4000-8000-000000000000/approve', adminToken);
    check('approve unknown -> 404 ENTRY_NOT_FOUND', missing.status === 404 && missing.body['code'] === 'ENTRY_NOT_FOUND', missing.body);

    const today = dateInTz();
    const newShift = await call('POST', '/shifts', adminToken, {
      userId,
      plannedStart: new Date(Date.now() + 86_400_000).toISOString(),
      plannedEnd: new Date(Date.now() + 86_400_000 + 8 * 3_600_000).toISOString(),
      location: 'Main Branch',
    });
    const shiftId = typeof newShift.body['id'] === 'string' ? newShift.body['id'] : '';
    check('admin POST /shifts 201', newShift.status === 201 && newShift.body['employeeName'] === 'Smoke Test', newShift.body);

    const cancel = await call('PATCH', `/shifts/${shiftId}`, adminToken, { status: 'cancelled' });
    check('admin cancel shift', cancel.status === 200 && cancel.body['status'] === 'cancelled', cancel.body);

    const shiftList = await call('GET', `/shifts?from=${addDays(today, -14)}&to=${today}`, adminToken);
    check('admin GET /shifts (seeded)', shiftList.status === 200 && Array.isArray(shiftList.body['items']) && shiftList.body['items'].length > 0, { status: shiftList.status });

    const empShift = await call('POST', '/shifts', token, { userId, plannedStart: new Date().toISOString(), plannedEnd: new Date(Date.now() + 3_600_000).toISOString(), location: 'X' });
    check('employee POST /shifts -> 403', empShift.status === 403, empShift.body);

    const from = addDays(today, -14);
    const summary = await call('GET', `/reports/summary?from=${from}&to=${today}&groupBy=week`, adminToken);
    const totals = summary.body['totals'] as Json | undefined;
    check('GET /reports/summary', summary.status === 200 && Number(totals?.['entries']) > 0, totals);

    const exp = await call('GET', `/reports/export?from=${from}&to=${today}`, adminToken);
    const exportPath = typeof exp.headers['x-export-path'] === 'string' ? exp.headers['x-export-path'] : '';
    if (exportPath) exportPaths.push(exportPath);
    check(
      'GET /reports/export text/csv',
      exp.status === 200 &&
        String(exp.headers['content-type']).startsWith('text/csv') &&
        exp.raw.startsWith('period,employee,entries,worked_hours,overtime_hours,late_arrivals') &&
        exportPath.length > 0,
      exp.raw.slice(0, 200),
    );

    const notFound = await call('GET', '/nope');
    check('unknown route -> 404 shape', notFound.status === 404 && notFound.body['statusCode'] === 404 && typeof notFound.body['message'] === 'string', notFound.body);
  } finally {
    if (exportPaths.length > 0) {
      const { error } = await service.storage.from('exports').remove(exportPaths);
      check('cleanup: export objects removed', !error, error?.message);
    }
    if (userId) {
      const { error } = await service.auth.admin.deleteUser(userId);
      check('cleanup: throwaway user deleted', !error, error?.message);
    }
    await app.close();
  }
}

main()
  .then(() => {
    process.stdout.write(failures === 0 ? '\nSMOKE OK\n' : `\nSMOKE FAILED (${failures})\n`);
    process.exit(failures === 0 ? 0 : 1);
  })
  .catch((error: unknown) => {
    process.stderr.write(`Smoke crashed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exit(1);
  });

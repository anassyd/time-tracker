import { describe, expect, it } from 'vitest';
import { detectImageType } from '../src/modules/auth/auth.service.js';
import { toCsv } from '../src/modules/reports/reports.service.js';
import { fromPostgrest } from '../src/lib/errors.js';
import { addDays, mondayOf, zonedTimeToUtc } from '../src/lib/time.js';

describe('time helpers', () => {
  it('converts Cairo wall time to UTC (winter, UTC+2)', () => {
    expect(zonedTimeToUtc('2026-12-21', 9, 0).toISOString()).toBe('2026-12-21T07:00:00.000Z');
  });
  it('computes Monday and adds days', () => {
    expect(mondayOf('2026-12-24')).toBe('2026-12-21');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('error mapping', () => {
  it('maps P0001 domain codes to their HTTP status', () => {
    const err = fromPostgrest({ code: 'P0001', message: 'ENTRY_ALREADY_OPEN', details: 'You are already clocked in' });
    expect(err.statusCode).toBe(409);
    expect(err.code).toBe('ENTRY_ALREADY_OPEN');
  });
  it('hides unknown database errors', () => {
    const err = fromPostgrest({ code: '42P01', message: 'relation "x" does not exist' });
    expect(err.statusCode).toBe(500);
    expect(err.message).toBe('Internal server error');
  });
});

describe('csv + uploads', () => {
  it('escapes CSV cells and neutralises formulas', () => {
    const csv = toCsv({
      from: '2026-12-01',
      to: '2026-12-07',
      groupBy: 'week',
      rows: [
        { periodStart: '2026-11-30', userId: '00000000-0000-4000-8000-000000000000', employeeName: '=Hassan, A', weeklyTargetHours: 40, entries: 5, workedMinutes: 2430, overtimeMinutes: 30, lateArrivals: 1 },
      ],
      totals: { entries: 5, workedMinutes: 2430, overtimeMinutes: 30, lateArrivals: 1 },
    });
    expect(csv.split('\r\n')[1]).toBe(`2026-11-30,"'=Hassan, A",5,40.50,0.50,1`);
  });
  it('detects images by magic bytes', () => {
    expect(detectImageType(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))?.mime).toBe('image/jpeg');
    expect(detectImageType(Buffer.from('hello world!'))).toBeNull();
  });
});

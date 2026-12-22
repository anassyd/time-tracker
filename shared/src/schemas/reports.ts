import { z } from 'zod';
import { isoDateSchema, uuidSchema } from './common.js';

export const reportGroupSchema = z.enum(['day', 'week', 'month']);
export type ReportGroup = z.infer<typeof reportGroupSchema>;

/** GET /reports/summary and /reports/export — dates in facility timezone, inclusive. */
export const reportQuerySchema = z
  .object({
    from: isoDateSchema,
    to: isoDateSchema,
    groupBy: reportGroupSchema.default('day'),
    userId: uuidSchema.optional(),
  })
  .strict()
  .refine((v) => v.to >= v.from, { message: 'to must not be before from', path: ['to'] });
export type ReportQuery = z.infer<typeof reportQuerySchema>;

export const reportRowSchema = z.object({
  /** First day of the day / ISO week (Monday) / month. */
  periodStart: isoDateSchema,
  userId: uuidSchema,
  employeeName: z.string(),
  weeklyTargetHours: z.number(),
  entries: z.number().int(),
  workedMinutes: z.number().int(),
  overtimeMinutes: z.number().int(),
  lateArrivals: z.number().int(),
});
export type ReportRow = z.infer<typeof reportRowSchema>;

export const reportTotalsSchema = z.object({
  entries: z.number().int(),
  workedMinutes: z.number().int(),
  overtimeMinutes: z.number().int(),
  lateArrivals: z.number().int(),
});
export type ReportTotals = z.infer<typeof reportTotalsSchema>;

export const reportSummaryResponseSchema = z.object({
  from: isoDateSchema,
  to: isoDateSchema,
  groupBy: reportGroupSchema,
  rows: z.array(reportRowSchema),
  totals: reportTotalsSchema,
});
export type ReportSummary = z.infer<typeof reportSummaryResponseSchema>;

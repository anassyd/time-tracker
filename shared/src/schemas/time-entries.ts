import { z } from 'zod';
import {
  isoDateSchema,
  isoDateTimeSchema,
  paginatedSchema,
  paginationQuerySchema,
  uuidSchema,
} from './common.js';

export const entryStatusSchema = z.enum(['pending', 'approved', 'corrected']);
export type EntryStatus = z.infer<typeof entryStatusSchema>;

export const breakResponseSchema = z.object({
  id: uuidSchema,
  timeEntryId: uuidSchema,
  startAt: isoDateTimeSchema,
  endAt: isoDateTimeSchema.nullable(),
});
export type Break = z.infer<typeof breakResponseSchema>;

export const entryShiftSchema = z.object({
  id: uuidSchema,
  plannedStart: isoDateTimeSchema,
  plannedEnd: isoDateTimeSchema,
  location: z.string(),
});

export const timeEntryResponseSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
  employeeName: z.string(),
  shift: entryShiftSchema.nullable(),
  clockIn: isoDateTimeSchema,
  clockOut: isoDateTimeSchema.nullable(),
  status: entryStatusSchema,
  correctedBy: uuidSchema.nullable(),
  correctedByName: z.string().nullable(),
  correctionNote: z.string().nullable(),
  /** Calendar day of clock-in in the facility timezone. */
  workDate: isoDateSchema,
  breaks: z.array(breakResponseSchema),
  /** Taken breaks + auto-deducted mandatory break minutes (G-04). */
  breakMinutes: z.number().int(),
  autoBreakMinutes: z.number().int(),
  workedMinutes: z.number().int(),
  overtimeMinutes: z.number().int(),
  lateMinutes: z.number().int(),
  isLate: z.boolean(),
  isOnBreak: z.boolean(),
});
export type TimeEntry = z.infer<typeof timeEntryResponseSchema>;

export const timeEntryPageResponseSchema = paginatedSchema(timeEntryResponseSchema);
export type TimeEntryPage = z.infer<typeof timeEntryPageResponseSchema>;

const openFilter = z.enum(['true', 'false']).optional();

/** GET /time-entries/my — paginated, newest first. */
export const myTimeEntriesQuerySchema = paginationQuerySchema
  .extend({
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    status: entryStatusSchema.optional(),
    open: openFilter,
  })
  .strict();
export type MyTimeEntriesQuery = z.infer<typeof myTimeEntriesQuerySchema>;

/** GET /time-entries — admin; filter by employee, date range, status, open. */
export const listTimeEntriesQuerySchema = myTimeEntriesQuerySchema
  .extend({ userId: uuidSchema.optional() })
  .strict();
export type ListTimeEntriesQuery = z.infer<typeof listTimeEntriesQuerySchema>;

/** Clock and break actions take no body: timestamps are set by the server. */
export const emptyBodySchema = z.object({}).strict();

/** PATCH /time-entries/:id — admin correction with mandatory note (G-07). */
export const correctTimeEntrySchema = z
  .object({
    clockIn: isoDateTimeSchema.optional(),
    clockOut: isoDateTimeSchema.optional(),
    correctionNote: z.string().trim().min(3).max(500),
  })
  .strict()
  .refine((v) => !v.clockIn || !v.clockOut || Date.parse(v.clockOut) > Date.parse(v.clockIn), {
    message: 'clockOut must be after clockIn',
    path: ['clockOut'],
  });
export type CorrectTimeEntryInput = z.infer<typeof correctTimeEntrySchema>;

export const breakRuleResponseSchema = z.object({
  id: uuidSchema,
  minWorkMinutes: z.number().int(),
  requiredBreakMinutes: z.number().int(),
});
export type BreakRule = z.infer<typeof breakRuleResponseSchema>;
export const breakRuleListResponseSchema = z.object({ items: z.array(breakRuleResponseSchema) });
export type BreakRuleList = z.infer<typeof breakRuleListResponseSchema>;

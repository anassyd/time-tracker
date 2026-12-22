import { z } from 'zod';
import { isoDateSchema, isoDateTimeSchema, uuidSchema } from './common.js';

export const shiftStatusSchema = z.enum(['planned', 'cancelled']);
export type ShiftStatus = z.infer<typeof shiftStatusSchema>;

export const locationSchema = z.string().trim().min(1).max(120);

export const shiftResponseSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
  employeeName: z.string().nullable(),
  plannedStart: isoDateTimeSchema,
  plannedEnd: isoDateTimeSchema,
  location: z.string(),
  status: shiftStatusSchema,
  createdAt: isoDateTimeSchema,
});
export type Shift = z.infer<typeof shiftResponseSchema>;
export const shiftListResponseSchema = z.object({ items: z.array(shiftResponseSchema) });
export type ShiftList = z.infer<typeof shiftListResponseSchema>;

const MAX_SHIFT_MS = 24 * 60 * 60 * 1000;

/** GET /shifts/my — date range in facility timezone (defaults: today .. today+13). */
export const myShiftsQuerySchema = z
  .object({ from: isoDateSchema.optional(), to: isoDateSchema.optional() })
  .strict();
export type MyShiftsQuery = z.infer<typeof myShiftsQuerySchema>;

/** GET /shifts — admin; filter by employee and week (weekStart) or by date range. */
export const listShiftsQuerySchema = z
  .object({
    userId: uuidSchema.optional(),
    weekStart: isoDateSchema.optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
    includeCancelled: z.enum(['true', 'false']).optional(),
  })
  .strict();
export type ListShiftsQuery = z.infer<typeof listShiftsQuerySchema>;

export const createShiftSchema = z
  .object({
    userId: uuidSchema,
    plannedStart: isoDateTimeSchema,
    plannedEnd: isoDateTimeSchema,
    location: locationSchema,
  })
  .strict()
  .refine((v) => Date.parse(v.plannedEnd) > Date.parse(v.plannedStart), {
    message: 'plannedEnd must be after plannedStart',
    path: ['plannedEnd'],
  })
  .refine((v) => Date.parse(v.plannedEnd) - Date.parse(v.plannedStart) <= MAX_SHIFT_MS, {
    message: 'A shift can be at most 24 hours',
    path: ['plannedEnd'],
  });
export type CreateShiftInput = z.infer<typeof createShiftSchema>;

/** PATCH /shifts/:id — update or cancel ({ status: 'cancelled' }, G-06). */
export const updateShiftSchema = z
  .object({
    userId: uuidSchema.optional(),
    plannedStart: isoDateTimeSchema.optional(),
    plannedEnd: isoDateTimeSchema.optional(),
    location: locationSchema.optional(),
    status: shiftStatusSchema.optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' })
  .refine(
    (v) => !v.plannedStart || !v.plannedEnd || Date.parse(v.plannedEnd) > Date.parse(v.plannedStart),
    { message: 'plannedEnd must be after plannedStart', path: ['plannedEnd'] },
  );
export type UpdateShiftInput = z.infer<typeof updateShiftSchema>;

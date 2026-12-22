import { z } from 'zod';
import { isoDateSchema, isoDateTimeSchema, uuidSchema } from './common.js';

/** Kinds of absence an admin can record for an employee (D-35). */
export const LEAVE_TYPES = ['vacation', 'sick', 'permission', 'excuse'] as const;
export const leaveTypeSchema = z.enum(LEAVE_TYPES);
export type LeaveType = z.infer<typeof leaveTypeSchema>;

const noteSchema = z.string().trim().max(500);

export const leaveResponseSchema = z.object({
  id: uuidSchema,
  userId: uuidSchema,
  employeeName: z.string(),
  type: leaveTypeSchema,
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  note: z.string().nullable(),
  createdByName: z.string().nullable(),
  createdAt: isoDateTimeSchema,
});
export type Leave = z.infer<typeof leaveResponseSchema>;

export const leaveListResponseSchema = z.object({ items: z.array(leaveResponseSchema) });
export type LeaveList = z.infer<typeof leaveListResponseSchema>;

/** GET /leaves — leaves overlapping [from, to] (inclusive), optionally for one employee. */
export const listLeavesQuerySchema = z
  .object({
    userId: uuidSchema.optional(),
    from: isoDateSchema.optional(),
    to: isoDateSchema.optional(),
  })
  .strict();
export type ListLeavesQuery = z.infer<typeof listLeavesQuerySchema>;

/** POST /leaves — dates are facility-timezone calendar days, end inclusive. */
export const createLeaveSchema = z
  .object({
    userId: uuidSchema,
    type: leaveTypeSchema,
    startDate: isoDateSchema,
    endDate: isoDateSchema,
    note: noteSchema.optional(),
  })
  .strict()
  .refine((v) => v.endDate >= v.startDate, { message: 'End date must not be before start date', path: ['endDate'] });
export type CreateLeaveInput = z.infer<typeof createLeaveSchema>;

/** PATCH /leaves/:id — the employee of a leave cannot change. */
export const updateLeaveSchema = z
  .object({
    type: leaveTypeSchema.optional(),
    startDate: isoDateSchema.optional(),
    endDate: isoDateSchema.optional(),
    note: noteSchema.nullable().optional(),
  })
  .strict()
  .refine((v) => Object.keys(v).length > 0, { message: 'Nothing to update' })
  .refine((v) => !v.startDate || !v.endDate || v.endDate >= v.startDate, {
    message: 'End date must not be before start date',
    path: ['endDate'],
  });
export type UpdateLeaveInput = z.infer<typeof updateLeaveSchema>;

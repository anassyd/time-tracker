import { z } from 'zod';
import { isoDateTimeSchema, uuidSchema } from './common.js';
import { emailSchema, nameSchema, roleSchema } from './auth.js';

/** An account as the admin sees it. Never carries a password or any credential. */
export const employeeResponseSchema = z.object({
  id: uuidSchema,
  name: z.string(),
  email: z.string(),
  role: roleSchema,
  weeklyTargetHours: z.number(),
  createdAt: isoDateTimeSchema,
});
export type Employee = z.infer<typeof employeeResponseSchema>;

export const employeeListResponseSchema = z.object({ items: z.array(employeeResponseSchema) });
export type EmployeeList = z.infer<typeof employeeListResponseSchema>;

/**
 * POST /employees — admin adds an employee by name + email only. The employee receives an invite
 * email and sets their own password, so no password ever passes through the dashboard (D-32).
 */
export const createEmployeeSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    weeklyTargetHours: z.number().min(0).max(168).default(40),
  })
  .strict();
export type CreateEmployeeInput = z.input<typeof createEmployeeSchema>;

/** PATCH /employees/:id — admin edits name and/or weekly target (D-35). Role and email are not editable here. */
export const updateEmployeeSchema = z
  .object({
    name: nameSchema.optional(),
    weeklyTargetHours: z.number().min(0).max(168).optional(),
  })
  .strict()
  .refine((v) => v.name !== undefined || v.weeklyTargetHours !== undefined, {
    message: 'Nothing to update',
  });
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;

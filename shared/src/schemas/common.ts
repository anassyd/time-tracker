import { z } from 'zod';

export const uuidSchema = z.uuid();
/** ISO-8601 instant with offset, e.g. 2026-12-21T08:00:00.000Z */
export const isoDateTimeSchema = z.iso.datetime({ offset: true });
/** Calendar date in the facility timezone, YYYY-MM-DD */
export const isoDateSchema = z.iso.date();

export const idParamsSchema = z.object({ id: uuidSchema }).strict();
export type IdParams = z.infer<typeof idParamsSchema>;

export const MAX_PAGE_SIZE = 100;
export const paginationQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(20),
  })
  .strict();

export function paginatedSchema<T extends z.ZodTypeAny>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.number().int(),
    pageSize: z.number().int(),
    total: z.number().int(),
  });
}

/** Spec error shape { statusCode, error, message } plus optional code/details (G-10). */
export const errorResponseSchema = z.object({
  statusCode: z.number().int(),
  error: z.string(),
  message: z.string(),
  code: z.string().optional(),
  details: z
    .array(z.object({ path: z.string(), message: z.string() }))
    .optional(),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;

export const messageResponseSchema = z.object({ message: z.string() });
export type MessageResponse = z.infer<typeof messageResponseSchema>;

/** Query booleans arrive as strings. */
export const queryBooleanSchema = z
  .enum(['true', 'false'])
  .transform((v) => v === 'true');

import { useState } from 'react';
import type { z } from 'zod';

import type { TranslationKey } from '@/i18n';
import { isApiError } from '@/lib/api/errors';

export type FieldErrors<F extends string> = Partial<Record<F, TranslationKey>>;

/**
 * Client-side validation with the shared Zod schemas (UX only) plus mapping of a server 400
 * (`details[].path`) back onto the same fields.
 */
export function useFormErrors<F extends string>(messages: Readonly<Record<F, TranslationKey>>) {
  const [errors, setErrors] = useState<FieldErrors<F>>({});
  const fields = Object.keys(messages) as F[];

  const isField = (value: unknown): value is F => typeof value === 'string' && fields.includes(value as F);

  function validate<S extends z.ZodType>(schema: S, values: unknown): z.infer<S> | null {
    const result = schema.safeParse(values);
    if (result.success) {
      setErrors({});
      return result.data;
    }
    const next: FieldErrors<F> = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0];
      if (isField(field)) next[field] = messages[field];
    }
    setErrors(next);
    return null;
  }

  /** Returns true when the server error was mapped onto fields. */
  function applyServerError(error: unknown): boolean {
    if (!isApiError(error) || error.statusCode !== 400 || !error.details) return false;
    const next: FieldErrors<F> = {};
    for (const detail of error.details) {
      const field = detail.path.split('.').pop();
      if (isField(field)) next[field] = messages[field];
    }
    setErrors(next);
    return Object.keys(next).length > 0;
  }

  return { errors, validate, applyServerError, clear: () => setErrors({}) };
}

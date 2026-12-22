import { ApiError } from './client';

export type FieldErrors<K extends string> = Partial<Record<K, string>>;

function lastSegment(path: string): string {
  const parts = path.split(/[.[\]/]/).filter(Boolean);
  return parts[parts.length - 1] ?? path;
}

/** Server 400 `details[].path` → per-field messages (first message per field). */
export function apiFieldErrors<K extends string>(error: unknown, fields: readonly K[]): FieldErrors<K> {
  const result: FieldErrors<K> = {};
  if (!(error instanceof ApiError)) return result;
  for (const detail of error.details) {
    const key = lastSegment(detail.path);
    const field = fields.find((f) => f === key);
    if (field && !result[field]) result[field] = detail.message;
  }
  return result;
}

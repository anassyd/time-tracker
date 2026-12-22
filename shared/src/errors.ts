/**
 * Stable domain error codes (G-10). Clients branch on `code`, never on `message`.
 * Codes raised by Postgres functions (SQLSTATE P0001, message = code) map to the HTTP status below.
 */
export const ERROR_STATUS = {
  // auth
  AUTH_REQUIRED: 401,
  AUTH_TOKEN_EXPIRED: 401,
  AUTH_INVALID_CREDENTIALS: 401,
  AUTH_EMAIL_TAKEN: 409,
  FORBIDDEN: 403,
  // generic
  VALIDATION_ERROR: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
  PAYLOAD_TOO_LARGE: 413,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  // time entries & breaks
  ENTRY_ALREADY_OPEN: 409,
  NO_OPEN_ENTRY: 409,
  ENTRY_NOT_FOUND: 404,
  ENTRY_NOT_OPEN: 409,
  ENTRY_NOT_CLOSED: 409,
  ENTRY_ALREADY_APPROVED: 409,
  BREAK_ALREADY_RUNNING: 409,
  BREAK_NOT_FOUND: 404,
  BREAK_NOT_RUNNING: 409,
  CORRECTION_NOTE_REQUIRED: 422,
  INVALID_TIME_RANGE: 422,
  INVALID_GROUP: 400,
  // shifts & profile
  SHIFT_NOT_FOUND: 404,
  EMPLOYEE_NOT_FOUND: 404,
  EMPLOYEE_NOT_DELETABLE: 409,
  LEAVE_NOT_FOUND: 404,
  LEAVE_OVERLAP: 409,
  INVALID_FILE: 415,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

export const ERROR_CODES = Object.keys(ERROR_STATUS) as ErrorCode[];

export function isErrorCode(value: unknown): value is ErrorCode {
  return typeof value === 'string' && value in ERROR_STATUS;
}

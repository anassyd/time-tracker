import { ERROR_STATUS, isErrorCode, type ErrorCode } from '@time-tracker/shared';

export interface ErrorDetail {
  path: string;
  message: string;
}

/** Domain error thrown by services; rendered by the errors plugin. */
export class AppError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details: ErrorDetail[] | undefined;

  constructor(code: ErrorCode, message: string, details?: ErrorDetail[]) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.statusCode = ERROR_STATUS[code];
    this.details = details;
  }
}

/** Minimal shape of PostgREST / Postgres errors returned by supabase-js. */
export interface PostgrestLikeError {
  code?: string;
  message: string;
  details?: string | null;
  hint?: string | null;
}

/**
 * Single mapping table from database errors to API errors.
 * P0001 = our SQL functions (message = ErrorCode, detail = human text).
 */
export function fromPostgrest(error: PostgrestLikeError, notFound: ErrorCode = 'NOT_FOUND'): AppError {
  if (error.code === 'P0001' && isErrorCode(error.message)) {
    return new AppError(error.message, error.details ?? error.message);
  }
  switch (error.code) {
    case '23505':
      return new AppError('CONFLICT', 'The resource already exists');
    case '23503':
      return new AppError(notFound, 'A referenced record does not exist');
    case '23514':
    case '22007':
    case '22008':
    case '22P02':
      return new AppError('VALIDATION_ERROR', 'Invalid value');
    case 'PGRST116':
      return new AppError(notFound, 'Not found');
    case '42501':
      return new AppError('FORBIDDEN', 'You are not allowed to do this');
    default: {
      const internal = new AppError('INTERNAL_ERROR', 'Internal server error');
      internal.cause = error;
      return internal;
    }
  }
}

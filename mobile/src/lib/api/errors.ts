import { type ErrorCode, isErrorCode } from '@time-tracker/shared';

export type ClientErrorCode = 'NETWORK_ERROR' | 'INVALID_RESPONSE' | 'UNKNOWN';

export interface ErrorDetail {
  readonly path: string;
  readonly message: string;
}

/** Typed API error built from the `{ statusCode, error, message, code?, details? }` envelope (G-10). */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode | ClientErrorCode;
  readonly details: readonly ErrorDetail[] | undefined;

  constructor(
    statusCode: number,
    code: string | undefined,
    message: string,
    details?: readonly ErrorDetail[],
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = isErrorCode(code)
      ? code
      : code === 'NETWORK_ERROR' || code === 'INVALID_RESPONSE'
        ? code
        : 'UNKNOWN';
    this.details = details;
  }

  get isNetworkError(): boolean {
    return this.code === 'NETWORK_ERROR';
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

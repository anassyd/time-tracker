import { STATUS_CODES } from 'node:http';
import fp from 'fastify-plugin';
import type { FastifyError, FastifyInstance, FastifyReply } from 'fastify';
import { hasZodFastifySchemaValidationErrors, isResponseSerializationError } from 'fastify-type-provider-zod';
import type { ErrorCode, ErrorResponse } from '@time-tracker/shared';
import { AppError, type ErrorDetail } from '../lib/errors.js';

function send(
  reply: FastifyReply,
  statusCode: number,
  message: string,
  code?: ErrorCode,
  details?: ErrorDetail[],
): FastifyReply {
  const body: ErrorResponse = {
    statusCode,
    error: STATUS_CODES[statusCode] ?? 'Error',
    message,
    ...(code ? { code } : {}),
    ...(details && details.length > 0 ? { details } : {}),
  };
  return reply.code(statusCode).type('application/json; charset=utf-8').send(body);
}

const FALLBACK_CODES: Partial<Record<number, ErrorCode>> = {
  400: 'VALIDATION_ERROR',
  401: 'AUTH_REQUIRED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  413: 'PAYLOAD_TOO_LARGE',
  415: 'INVALID_FILE',
  429: 'RATE_LIMITED',
};

/** Single error handler rendering the spec shape { statusCode, error, message } (+ code/details, G-10). */
export const errorsPlugin = fp(
  async (app: FastifyInstance): Promise<void> => {
    app.setErrorHandler((err: FastifyError | AppError | Error, request, reply) => {
      if (hasZodFastifySchemaValidationErrors(err)) {
        const context = 'validationContext' in err && typeof err.validationContext === 'string' ? err.validationContext : '';
        const details = err.validation.map((v) => ({
          path: [context, v.instancePath.replace(/^\//, '').replace(/\//g, '.')].filter((p) => p.length > 0).join('.'),
          message: v.message ?? 'Invalid value',
        }));
        return send(reply, 400, 'Invalid request', 'VALIDATION_ERROR', details);
      }
      if (err instanceof AppError) {
        if (err.statusCode >= 500) request.log.error({ err, cause: err.cause }, 'internal error');
        return send(reply, err.statusCode, err.message, err.code, err.details);
      }
      if (isResponseSerializationError(err)) {
        request.log.error({ issues: err.cause.issues, url: err.url }, 'response did not match schema');
        return send(reply, 500, 'Internal server error', 'INTERNAL_ERROR');
      }
      const statusCode = 'statusCode' in err && typeof err.statusCode === 'number' ? err.statusCode : 500;
      if (statusCode >= 400 && statusCode < 500) {
        const message = statusCode === 429 ? 'Too many requests, please try again later' : err.message;
        return send(reply, statusCode, message, FALLBACK_CODES[statusCode]);
      }
      request.log.error({ err }, 'unhandled error');
      return send(reply, 500, 'Internal server error', 'INTERNAL_ERROR');
    });

    app.setNotFoundHandler((request, reply) =>
      send(reply, 404, `Route ${request.method} ${request.url.split('?')[0] ?? ''} not found`, 'NOT_FOUND'),
    );
  },
  { name: 'errors' },
);

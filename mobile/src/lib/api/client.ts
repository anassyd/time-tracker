import { errorResponseSchema } from '@time-tracker/shared';
import type { z } from 'zod';

import { useAuthStore } from '@/features/auth/store/auth.store';
import { logger } from '@/lib/logger';

import { ApiError } from './errors';

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/+$/, '');

export type QueryValue = string | number | boolean | undefined;

interface RequestOptions<S extends z.ZodType> {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  /** JSON body, or FormData for multipart uploads. */
  body?: unknown;
  query?: Readonly<Record<string, QueryValue>>;
  schema: S;
  /** Public routes (login, register, forgot) don't send the token or trigger auto-logout. */
  isPublic?: boolean;
}

function buildUrl(path: string, query?: Readonly<Record<string, QueryValue>>): string {
  const params = Object.entries(query ?? {})
    .filter((entry): entry is [string, string | number | boolean] => entry[1] !== undefined)
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`);
  return `${API_URL}${path}${params.length > 0 ? `?${params.join('&')}` : ''}`;
}

/**
 * Typed fetch: attaches the access token, maps the error envelope to `ApiError`,
 * validates the response with the shared Zod schema and auto-logs out on 401 (G-08, no refresh).
 */
export async function apiRequest<S extends z.ZodType>(
  path: string,
  options: RequestOptions<S>,
): Promise<z.infer<S>> {
  const { method = 'GET', body, query, schema, isPublic = false } = options;
  const token = isPublic ? null : useAuthStore.getState().accessToken;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined && !isFormData) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    });
  } catch (error: unknown) {
    logger.warn(`Network error on ${method} ${path}`, error);
    throw new ApiError(0, 'NETWORK_ERROR', 'Network request failed');
  }

  const raw: unknown = await response.json().catch(() => undefined);

  if (!response.ok) {
    if (response.status === 401 && !isPublic) {
      await useAuthStore.getState().signOut('expired');
    }
    const parsed = errorResponseSchema.safeParse(raw);
    if (parsed.success) {
      throw new ApiError(response.status, parsed.data.code, parsed.data.message, parsed.data.details);
    }
    throw new ApiError(response.status, undefined, `Request failed with status ${response.status}`);
  }

  const result = schema.safeParse(raw);
  if (!result.success) {
    logger.error(`Unexpected response shape from ${method} ${path}`, result.error.issues);
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'Unexpected response from the server');
  }
  return result.data;
}

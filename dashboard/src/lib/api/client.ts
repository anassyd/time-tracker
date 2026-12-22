import type { z } from 'zod';
import { errorResponseSchema } from '@time-tracker/shared';
import { env } from '../env';
import { supabase } from '../supabase';

export interface ApiErrorDetail {
  readonly path: string;
  readonly message: string;
}

/** Typed API error (spec shape `{ statusCode, error, message }` + `code`/`details`, G-10). */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: string | undefined;
  readonly details: readonly ApiErrorDetail[];

  constructor(statusCode: number, message: string, code?: string, details: readonly ApiErrorDetail[] = []) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

/** statusCode 0 = network failure (API unreachable). */
export const NETWORK_ERROR = 'NETWORK_ERROR';
export const INVALID_RESPONSE = 'INVALID_RESPONSE';

export type QueryValue = string | number | boolean | undefined | null;
export type QueryParams = Readonly<Record<string, QueryValue>>;

interface RequestOptions {
  readonly method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  readonly query?: QueryParams;
  readonly body?: unknown;
}

function buildUrl(path: string, query?: QueryParams): string {
  const url = new URL(`${env.apiUrl}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === '') continue;
      url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

async function currentToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

async function send(path: string, options: RequestOptions, token: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json, text/csv' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  try {
    return await fetch(buildUrl(path, options.query), {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Network error';
    throw new ApiError(0, message, NETWORK_ERROR);
  }
}

function redirectToLogin(): void {
  if (window.location.pathname !== '/login') window.location.assign('/login?expired=1');
}

/** Sends a request; on 401 refreshes the Supabase session once and retries, else signs out → /login. */
async function sendWithRefresh(path: string, options: RequestOptions): Promise<Response> {
  const response = await send(path, options, await currentToken());
  if (response.status !== 401) return response;

  const { data, error } = await supabase.auth.refreshSession();
  const token = data.session?.access_token;
  if (error || !token) {
    await supabase.auth.signOut();
    redirectToLogin();
    return response;
  }
  const retried = await send(path, options, token);
  if (retried.status === 401) {
    await supabase.auth.signOut();
    redirectToLogin();
  }
  return retried;
}

async function toApiError(response: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    // Non-JSON error body: fall back to the HTTP status text below.
  }
  const parsed = errorResponseSchema.safeParse(body);
  if (parsed.success) {
    return new ApiError(parsed.data.statusCode, parsed.data.message, parsed.data.code, parsed.data.details ?? []);
  }
  return new ApiError(response.status, response.statusText || 'Request failed');
}

/** JSON request whose response is validated with a shared Zod schema. */
export async function apiRequest<S extends z.ZodType>(
  path: string,
  schema: S,
  options: RequestOptions = {},
): Promise<z.infer<S>> {
  const response = await sendWithRefresh(path, options);
  if (!response.ok) throw await toApiError(response);
  const json: unknown = await response.json();
  const parsed = schema.safeParse(json);
  if (!parsed.success) {
    throw new ApiError(500, 'Unexpected response from the server', INVALID_RESPONSE);
  }
  return parsed.data;
}

/** Downloads a file response (e.g. CSV export) and returns it with its suggested filename. */
export async function apiDownload(
  path: string,
  query: QueryParams,
  fallbackName: string,
): Promise<{ blob: Blob; filename: string }> {
  const response = await sendWithRefresh(path, { query });
  if (!response.ok) throw await toApiError(response);
  const disposition = response.headers.get('content-disposition') ?? '';
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(disposition);
  const filename = match?.[1] ? decodeURIComponent(match[1]) : fallbackName;
  return { blob: await response.blob(), filename };
}

/** Saves a Blob through a temporary object URL. */
export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

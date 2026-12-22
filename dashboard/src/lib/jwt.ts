import { z } from 'zod';

const claimsSchema = z.object({
  sub: z.string().optional(),
  email: z.string().optional(),
  app_role: z.string().optional(),
  exp: z.number().optional(),
});
export type TokenClaims = z.infer<typeof claimsSchema>;

/** Decodes the (already verified by Supabase) JWT payload. UI gating only; the API enforces roles. */
export function decodeToken(token: string): TokenClaims | null {
  const payload = token.split('.')[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const json: unknown = JSON.parse(new TextDecoder().decode(bytes));
    const result = claimsSchema.safeParse(json);
    return result.success ? result.data : null;
  } catch {
    // A malformed token is treated as "no claims"; the API rejects it anyway.
    return null;
  }
}

export function isAdminToken(token: string | undefined | null): boolean {
  if (!token) return false;
  return decodeToken(token)?.app_role === 'admin';
}

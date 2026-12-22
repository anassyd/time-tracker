---
name: authentication-and-authorization
description: Implement and review auth for the Time Tracker using Supabase Auth (not custom token logic) — backend proxy routes (register/login/forgot-password/me), Fastify JWT verification via JWKS or legacy secret, the app_role custom claim from a Custom Access Token Hook, requireRole guards, request-scoped Supabase client so RLS applies, Expo SecureStore session handling with auto-logout on expiry, and the admin-only dashboard guard. Use for any login, session, role or permission work.
---

# Authentication & Authorization (Supabase Auth + Fastify)

Rules: `.claude/rules/auth.md`. References: https://supabase.com/docs/guides/auth · https://supabase.com/docs/guides/auth/jwts · https://supabase.com/docs/guides/auth/auth-hooks/custom-access-token-hook · https://docs.expo.dev/versions/latest/sdk/securestore/
Roles: the spec says **employee vs. admin / manager**. Default (G-01): two roles, `employee` and `admin`; "manager" accounts are `admin`.

## What Supabase owns (do NOT re-implement)
- Password hashing and storage, email delivery for resets.
- Access-token issuing, refresh-token rotation, session revocation.
- So there's no custom refresh-token table and no home-made JWT signing.

## Backend routes (spec)
| Route | Implementation |
|---|---|
| `POST /auth/register` | `supabase.auth.signUp({ email, password, options: { data: { name } } })`. The `handle_new_user` trigger creates `profiles(role='employee')`. The client can never set the role |
| `POST /auth/login` | `supabase.auth.signInWithPassword` → `{ accessToken, expiresAt, user }` |
| `POST /auth/forgot-password` | `supabase.auth.resetPasswordForEmail(email, { redirectTo })` → always 202 |
| `GET /auth/me` | the profile incl. role (RLS: own row) + email |
No `/auth/refresh` or `/auth/logout` (G-08: auto-logout on expiry, logout is client-side).
Use a fresh, non-persisting Supabase client per call for these (`auth: { persistSession: false, autoRefreshToken: false }`), so one user's session never leaks into another request.

## Token verification (Fastify `auth` plugin)
```ts
// asymmetric signing keys (newer projects / local CLI may differ — check `supabase status` / docs)
const jwks = createRemoteJWKSet(new URL(`${SUPABASE_URL}/auth/v1/.well-known/jwks.json`));
const { payload } = await jwtVerify(token, jwks, { issuer: `${SUPABASE_URL}/auth/v1`, audience: 'authenticated' });
// legacy HS256 projects: jwtVerify(token, new TextEncoder().encode(SUPABASE_JWT_SECRET), {...})
request.user = { id: payload.sub, email: payload.email, role: payload.app_role };   // custom claim
```
- A missing or unknown `app_role` → 403. An invalid or expired token → 401.
- `app.requireRole('admin' | 'employee')` is a preHandler factory.
- `request.supabase` = `createClient(URL, ANON_KEY, { global: { headers: { Authorization: \`Bearer ${token}\` } }, auth: { persistSession: false } })`, so **RLS applies as the caller**.

## Role claim
The Custom Access Token Hook (`public.custom_access_token_hook`) adds `app_role` from `profiles.role` (SQL in the `supabase-database-design` skill). The reserved `role` claim stays `authenticated`.

## Authorization layers (deny by default)
1. Fastify guards on every non-public route. Public: `/auth/register`, `/auth/login`, `/auth/forgot-password`, `/health`. Admin-only (spec): `GET /shifts`, `POST /shifts`, `PATCH /shifts/:id`, `GET /time-entries`, `PATCH /time-entries/:id`, `PATCH /time-entries/:id/approve`, `GET /reports/summary`, `GET /reports/export`.
2. RLS on every table, evaluated with the caller's JWT.
3. SECURITY DEFINER functions (`clock_in`, `clock_out`, `start_break`, `end_break`, `correct_entry`, `approve_entry`) re-check `auth.uid()` and `app_role`.
4. Ownership is enforced in SQL (`user_id = auth.uid()`, and for breaks through the parent entry), never trusted from the request body. A resource the caller can't see → 404.

## Mobile session (Expo)
- SecureStore keys: `tt.access_token`, `tt.expires_at`.
- **Auto-logout on expiry** (spec): on `expires_at` or a 401, clear the session and route to login.
- Logout clears SecureStore, the session store and the query cache.

## Dashboard
- `supabase.auth.signInWithPassword` with the anon key. If `app_role` isn't `admin` → `signOut()` + an error toast.
- The API is called with `session.access_token`. A 401 → `refreshSession()` once → otherwise redirect to `/login`.

## Hardening checklist
- [ ] Register can't produce admins (strict Zod body + the trigger forces `employee`).
- [ ] Generic login and forgot messages. Rate limits on register, login and forgot.
- [ ] The service-role key exists only in `backend/.env` and is never logged or returned.
- [ ] Tokens never appear in logs (pino redaction) or in mobile AsyncStorage.

## Smoke checks
401 with no token · 403 for an employee on an admin route · register with `role` in the body → 400 · an employee can't end another employee's break.

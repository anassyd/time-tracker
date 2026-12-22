---
name: security-audit
description: Run a security audit of the API and mobile app (or a given scope/diff) against OWASP Top 10, OWASP API Security Top 10 and MASVS — auth, authorization/IDOR, validation, injection, secrets, data exposure, mobile storage, infra hardening and npm audit — and produce a severity-ranked findings report. Use as /security-audit [scope], before releases, or after changes to auth, permissions or personal data handling.
argument-hint: "[scope: path, module, 'diff', or 'full']"
---

# Security Audit

> **Autonomous delivery mode (`AGENTS.md` §1):** don't stop for approval, don't ask the owner questions, and don't write long PRD/design documents. Use the G-xx defaults in `AGENTS.md` or the simplest reasonable option, record it in one line in `docs/DECISIONS.md`, and keep building. Gates: typecheck + build + an API smoke test. Hard limits (`AGENTS.md` §12) still apply.

Scope: **$ARGUMENTS** (default: changes since the main branch, or the whole repo if there's no git history).

## Execution
1. Delegate to the `security-reviewer` agent with the scope, unless the scope is a single small file, in which case review it inline.
2. The reviewer is read-only. The Engineering Manager saves the report to `docs/reviews/security-YYYY-MM-DD-<scope>.md`.
3. Findings of Critical or High severity become fix tasks for the owning developer, each with a verification test.

## Checklist (mark each Pass / Fail / N/A with evidence)

### Authentication (API2:2023, A07:2021)
- [ ] Passwords are handled only by Supabase Auth. No plaintext anywhere.
- [ ] JWT verified via JWKS (or the env secret), `iss`/`aud`/`exp` checked, `app_role` claim required.
- [ ] No custom refresh-token storage (Supabase Auth owns sessions). Mobile auto-logs out on expiry.
- [ ] Rate limits on register, login and forgot-password. Generic error messages.

### Authorization (API1 BOLA, API5 BFLA, A01)
- [ ] Every non-public route has `app.authenticate` (+ `requireRole`). List routes without it and justify each: `grep -rn "preHandler" backend/src/modules`
- [ ] Every `:id` route (`/time-entries/:id/breaks`, `/breaks/:id/end`, admin `:id` routes) is scoped by owner or role through RLS and the SQL functions.
- [ ] Role and permission guards are on privileged routes.
- [ ] No authorization decisions are based on client-supplied role or owner fields.

### Input, mass assignment & injection (API3, API6, A03)
- [ ] Every route has Zod schemas for params, query, body and response. Bodies are `.strict()`.
- [ ] Zod request schemas (`.strict()`) don't accept server-controlled fields (`userId`, `role`, `status`, `correctedBy`, clock/break timestamps, `id` on create).
- [ ] RLS enabled on every table. SECURITY DEFINER functions have `search_path = ''` and role checks: `grep -n "security definer" -A3 backend/supabase/migrations/*.sql`
- [ ] Sort and filter fields are allow-listed.

### Data exposure (API3, A02)
- [ ] Response schemas only (Zod response shapes). Employees never receive other users' entries, shifts or profiles; no storage paths instead of signed URLs (avatars, exports): `grep -rn "supabaseAdmin" backend/src`
- [ ] Error responses have no stack traces or SQL.
- [ ] Logs have no secrets, tokens or full PII.

### Resource consumption (API4)
- [ ] Pagination caps, body size limits, throttling.

### Configuration (API8, A05)
- [ ] `helmet()` enabled. CORS allow-list (no `*` with credentials).
- [ ] Swagger disabled or protected in production.
- [ ] Env validation at startup. `.env.example` holds placeholders only.
- [ ] Secrets scan: `git log -p | grep -iE "secret|password|api[_-]?key|BEGIN (RSA|EC|OPENSSH) PRIVATE KEY"` (read-only). Recommend `gitleaks` if it's installed.

### Mobile (MASVS-STORAGE, -AUTH, -NETWORK, -PLATFORM)
- [ ] Tokens only in `expo-secure-store`: `grep -rn "AsyncStorage" mobile/src`
- [ ] No secrets in `EXPO_PUBLIC_*` or `app.config` `extra`.
- [ ] HTTPS API URL for non-dev builds.
- [ ] Deep-link params are validated. No authorization based on route params.
- [ ] No sensitive data in `console.log`.

### Infrastructure
- [ ] Dockerfile: non-root `USER`, multi-stage, no secrets in layers, `.dockerignore` covers `.env`.
- [ ] DB not exposed publicly in compose outside dev.

### Dependencies (A06)
```bash
npm audit --omit=dev
```

## Report format
```markdown
# Security Audit — <scope> — YYYY-MM-DD
## Summary  (counts by severity, release recommendation: Block / Fix before release / Acceptable)
## Findings
### SEC-001 <title>  — Severity: High — OWASP: API1:2023
Location: backend/src/…:42
Description / Exploit scenario / Recommended fix / Verification test
## Checklist results
## npm audit output (summary)
```
Severity: **Critical** (remote unauthenticated compromise or mass data exposure), **High** (authenticated privilege escalation, IDOR), **Medium** (requires unlikely conditions), **Low**, **Info**.

## Acceptance criteria
Every checklist item has a status with evidence, every finding has a file:line reference, a fix and a verification test, and the `npm audit` results come from real runs.

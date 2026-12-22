---
name: build-api
description: Workflow command — implement or modify Fastify REST routes exactly per docs/architecture/API_SPECIFICATION.md (shared Zod schemas, SQL functions via database-engineer, service, guarded route, error mapping, integration tests), then verify contract conformance. Invoke as /build-api <route list or spec section>.
argument-hint: "<'METHOD /path' list | API spec section>"
---

# /build-api

> **Autonomous delivery mode (`CLAUDE.md` §1):** don't stop for approval, don't ask the owner questions, and don't write long PRD/design documents. Use the G-xx defaults in `CLAUDE.md` or the simplest reasonable option, record it in one line in `docs/DECISIONS.md`, and keep building. Gates: typecheck + build + an API smoke test. Hard limits (`CLAUDE.md` §12) still apply.

Target: **$ARGUMENTS**

## Steps
1. Read `.claude/rules/backend.md`, `api-responses.md`, `auth.md`, `validation.md`, and the target section of `API_SPECIFICATION.md`.
2. **SQL needed?** If the route needs a new or changed table, function or policy, delegate to **database-engineer** first (migration + pgTAP + `db reset` + `test db`). Wait for it to finish.
3. Delegate to **backend-developer** with the route list, the spec section and the acceptance criteria (`backend-development` skill).
4. Verify it yourself:
   ```bash
   npm run typecheck -w backend && npm run lint -w backend
   (cd backend && npx supabase test db)
   npm test -w backend && npm run build -w backend
   ```
5. **Contract conformance**: compare every route's path, method, status codes and response schema with the spec (and with `/docs` OpenAPI if it's enabled). List any drift.
6. Auth or permission changes → `/security-audit diff`.

## Done when
Every target route matches the contract, the tests cover success, 400, 401, 403 and the domain errors, and every gate passes with real output.

---
name: backend-development
description: End-to-end procedure for implementing a backend feature in backend/ (Fastify + Supabase) — contract → shared Zod schemas → SQL function (via database-engineer) → service with per-request Supabase client → route with guards → error mapping → integration tests with app.inject against local Supabase. Use when adding or changing API routes or business logic.
---

# Backend Development (feature workflow)

> **Autonomous delivery mode (`AGENTS.md` §1):** don't stop for approval, don't ask the owner questions, and don't write long PRD/design documents. Use the G-xx defaults in `AGENTS.md` or the simplest reasonable option, record it in one line in `docs/DECISIONS.md`, and keep building. Gates: typecheck + build + an API smoke test. Hard limits (`AGENTS.md` §12) still apply.

See `fastify-best-practices` (framework), `supabase-database-design` (SQL), and `authentication-and-authorization`.

## Steps
1. **Contract**: read the route in `docs/architecture/API_SPECIFICATION.md`. If it's missing or wrong, stop and escalate.
2. **Shared schemas**: add or confirm the Zod schemas in `shared/src/schemas/` (request + response).
3. **Database**: if the logic needs invariants or atomicity, the SQL function is written by `database-engineer`, with pgTAP tests.
4. **Service** (`modules/<f>/<f>.service.ts`): take `SupabaseClient` (the request client) as a parameter. Call `.from()`/`.rpc()`. Map errors through `lib/errors.ts`. Map rows to response shapes validated by the Zod response schema (camelCase, signed URLs, no internal fields).
5. **Route** (`modules/<f>/<f>.routes.ts`): guards, schemas, status codes.
6. **Tests** (`test/<f>.test.ts`): success, 400, 401, 403, and each domain error.
7. **Docs**: update the API spec if an approved clarification changed it.
8. **Gates.**

## Example (shape only)
```ts
// time-entries.service.ts
export async function listMyEntries(db: SupabaseClient<Database>, q: ListMyEntriesQuery): Promise<Paginated<TimeEntry>> {
  const from = (q.page - 1) * q.pageSize;
  let query = db.from('time_entries').select('*, breaks(*)', { count: 'exact' })
    .order('clock_in', { ascending: false }).range(from, from + q.pageSize - 1);   // RLS limits rows to the caller
  if (q.from) query = query.gte('clock_in', q.from);
  const { data, error, count } = await query;
  if (error) throw fromPostgrest(error);
  return { items: data.map(toTimeEntry), page: q.page, pageSize: q.pageSize, total: count ?? 0 };
}

export async function clockIn(db: SupabaseClient<Database>): Promise<TimeEntry> {
  const { data, error } = await db.rpc('clock_in');            // server timestamp, one-open-entry check in SQL
  if (error) throw fromPostgrest(error);                        // P0001 'ENTRY_ALREADY_OPEN' → 409
  return toTimeEntry(data);
}
```

## Checklist
- [ ] Contract matched. Zod on params, query, body and response.
- [ ] Guarded. The request client is used (RLS). The service role is used only with a justification.
- [ ] No server-controlled fields are accepted (no client timestamps on clock/break actions, no `userId`, `status`, `correctedBy`). Employees only get their own data.
- [ ] Errors use the spec shape `{ statusCode, error, message }` (+ optional `code`).
- [ ] Tests cover the success, auth and domain error paths.

## Gates
`npm run typecheck -w backend && npm run lint -w backend && npm test -w backend && npm run build -w backend`

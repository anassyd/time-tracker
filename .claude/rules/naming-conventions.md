# Naming Conventions

| Thing | Convention | Example |
|---|---|---|
| Variables, functions | camelCase | `getUserById`, `isLoading` |
| Booleans | `is/has/can/should` prefix | `hasPermission` |
| Types, interfaces, classes, React components | PascalCase | `UserProfile`, `UsersService` |
| Constants (module-level, immutable) | UPPER_SNAKE_CASE | `MAX_PAGE_SIZE` |
| Backend files | kebab-case + role suffix | `time-entries.routes.ts`, `shifts.service.ts`, `auth.plugin.ts` |
| Mobile component files | PascalCase | `UserCard.tsx` |
| Mobile hooks | `use` + camelCase | `useUsers.ts` |
| Mobile stores | `<name>.store.ts`, hook `use<Name>Store` | `auth.store.ts` → `useAuthStore` |
| Expo Router routes | kebab-case / `[param]` / `(group)` | `app/(app)/users/[id].tsx` |
| Tests | same name + `.test.ts` (backend, Vitest) / `.test.tsx` (mobile, jest-expo) / `.test.sql` (pgTAP) | `time-entries.routes.test.ts` |
| Zod schemas (in `shared/`) | `<verb><Entity>Schema`, `<entity>ResponseSchema` (inferred types: `<Verb><Entity>Input`) | `createShiftSchema`, `timeEntryResponseSchema` |
| SQL tables | snake_case plural (spec names kept) | `time_entries`, `break_rules` (spec names) |
| SQL columns | snake_case. API JSON maps them to camelCase | `planned_start` → `plannedStart` |
| SQL indexes / policies / functions | `<table>_<cols>_idx`, `<table>_<action>_<who>`, verb_noun functions | `time_entries_user_id_clock_in_idx`, `time_entries_select_own_or_admin`, `clock_in` |
| REST paths | kebab-case plural nouns | `/time-entries/clock-in`, `/breaks/:id/end` |
| JSON fields | camelCase | `{ "createdAt": "..." }` |
| Env vars | UPPER_SNAKE_CASE; mobile public vars must start with `EXPO_PUBLIC_` | `DATABASE_URL`, `EXPO_PUBLIC_API_URL` |
| Error codes (G-10) | UPPER_SNAKE_CASE, domain-prefixed | `ENTRY_ALREADY_OPEN`, `AUTH_TOKEN_EXPIRED` |
| Git branches | `<type>/<short-kebab>` | `feat/user-invite`, `fix/token-refresh` |
| Migrations | Supabase CLI timestamp + snake_case | `20270101120000_core_schema.sql` |

Avoid abbreviations unless they're universal (`id`, `url`, `dto`). Names describe intent, not type (`users`, not `userArray`).

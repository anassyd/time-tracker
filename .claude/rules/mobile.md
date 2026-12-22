---
paths:
  - "mobile/**"
---
# Mobile Rules (Expo / React Native)

Design source: the spec PDF (Part 1) and `docs/PLAN.md`.

## Platform
- Expo SDK latest stable, managed workflow (CNG). `ios/`/`android/` are generated and git-ignored.
- Install packages with `npx expo install <pkg>`. Run `npx expo-doctor` after dependency changes. Record non-obvious libraries in `docs/DECISIONS.md`.
- Check the installed SDK before using any API. The pre-installed `expo-*` skills and docs.expo.dev are authoritative.

## Routing (Expo Router)
- `src/app/(auth)` holds the signed-out screens (login, registration, forgot password). `src/app/(app)` holds the tabs **Clock · Shifts · History · Profile** (spec).
- Screens are thin. Logic lives in feature hooks.

## State
- Server state → TanStack Query. Session/UI state → Zustand (no persistence of tokens).
- Tokens → SecureStore only (`tt.access_token`, `tt.refresh_token`, `tt.expires_at`). Auto-logout on expiry (spec).

## Time clock (spec rules)
- A large clock-in / clock-out button with a live running timer. Today's planned shift vs. actual time, side by side.
- Start / end break from the time clock with a running break timer. Show the break rules in-app (for example "30 min required after 6 h") and warn when a rule isn't met.
- Clock and break timestamps come from the **server** response. The client never sends them. The live timer is derived from the server `clock_in` / `start_at` values.
- Shifts tab: upcoming planned shifts (date, start, end, location). History tab: past entries per day / week with hours, overtime and a status badge (pending / approved / corrected).
- No offline mode (G-12): show a clear offline/error state with a retry; never fake a clock action locally.

## Language (Must)
- Arabic + English via a typed `en`/`ar` dictionary in `src/lib/i18n/` (no extra dependency; `ar` typed against `en` keys). Language switch on the Profile tab, persisted (not in SecureStore).
- Arabic turns on full RTL (`I18nManager.forceRTL` + reload, or start/end styles everywhere; never `left`/`right`). Icons that imply direction are mirrored.
- Dates, times, hours and durations use `Intl.DateTimeFormat` / `Intl.NumberFormat` with the current locale. No hard-coded UI strings, built with each screen.

## UI (the spec says polish is a prerequisite)
- Theme tokens only. Pull-to-refresh, loading skeletons, error (with retry) and empty states on **every** screen.
- Lists use FlatList. Accessibility roles and labels, targets ≥ 44 pt, status shown with colour plus text or icon.

## Quality gates
`npm run typecheck -w mobile` · `npx expo lint` · `npm test -w mobile` · `npx expo-doctor` · `npx expo export --platform android`

# Time Tracker — Mobile (Expo)

Employee time clock: sign in, clock in/out with a live timer, take breaks, see upcoming shifts, history and your profile. English + Arabic (RTL), light/dark theme.

Stack: Expo SDK 58, Expo Router (typed routes, `NativeTabs`), TanStack Query, Zustand, Expo SecureStore, Reanimated, shared Zod contract from `@time-tracker/shared`.

## Setup

1. From the **repo root**, install all workspaces and build the shared contract:
   ```bash
   npm install
   npm run build -w shared
   ```
2. Start the backend (local Supabase + API on port 3000). See `backend/README.md`.
3. Configure the API URL:
   ```bash
   cd mobile
   cp .env.example .env
   ```
   - iOS simulator / web: `EXPO_PUBLIC_API_URL=http://localhost:3000`
   - Android emulator: `EXPO_PUBLIC_API_URL=http://10.0.2.2:3000`
   - Physical device (Expo Go): your computer's LAN IP, for example `http://192.168.1.10:3000`. The phone and computer must be on the same network, and the API must listen on `0.0.0.0`.
4. Run it:
   ```bash
   npx expo start
   ```
   Press `a` (Android), `i` (iOS) or scan the QR code with Expo Go.

## Demo credentials

| Role | Email | Password |
|---|---|---|
| Employee | `employee@demo.local` | `Demo@12345` |

Any signed-in user can use the mobile app (G-12).

## Features

- **Auth**: login, register, forgot password. The access token and its expiry live only in SecureStore. The app logs out automatically when the token expires (timer, foreground check, and any 401).
- **Clock**: big clock-in/out button, live worked-time timer (breaks excluded), start/end break with a running break timer, today's planned shift vs. actual side by side, the break rules (from `GET /break-rules`) with a warning and a clock-out confirmation when a rule isn't met.
- **Shifts**: upcoming shifts for 4 weeks, grouped by day, with location and a cancelled badge.
- **History**: entries by day or by week (weekly total vs. weekly target), with overtime, late and status badges, correction notes, and infinite scroll.
- **Profile**: avatar upload (image picker → `PUT /auth/me/avatar`), details, language switch (English / العربية), theme (system / light / dark), sign out.
- **Look**: same glassmorphism as the dashboard (D-34) — full-screen gradient surface with radial glows (`GradientBackground`), frosted glass cards (`Glass`/`Card`: `expo-blur` on iOS, translucent fill on Android, solid when the OS "reduce transparency" setting is on), blue gradient primary buttons, dashboard soft pills, pastel initials avatars, KPI mini bars and a tick-ring donut (plain views, no SVG).

Every list has pull-to-refresh, skeletons, an empty state and an error state with retry. After a failed clock or break action the app refetches the server state instead of retrying.

## Arabic / RTL

The layout flips immediately when you pick العربية (start/end styles and the `direction` style on every screen). Native navigation chrome (the tab bar order) follows after an app restart, because React Native reads `I18nManager` at launch.

## Structure

```
src/app/            Expo Router routes (thin): (auth)/login, register, forgot-password; (app)/index (Clock), shifts, history, profile
src/features/       auth, clock, shifts, history, profile, settings — api/, components/, hooks/, store/
src/components/ui/  design system: AppText, Button, Card, Badge, Banner, Skeleton, States, TextField, Segmented, Screen, Toast
src/lib/            api client (typed ApiError), secure storage, query client, time helpers (Africa/Cairo)
src/i18n/           en.ts (keys) + ar.ts (typed against en), useT / useLocale / useDirection
src/theme/          color tokens (light + dark), spacing, radii, typography
```

## Checks

```bash
npm run typecheck -w mobile
npx expo export --platform android   # bundle check, no cloud build
npx expo-doctor
```

# Handoff
- **Phase:** Phase 4 — Tasks 1–3 DONE (`/checkpoint`); Tasks 4–5 (Phase 4 UI, Maestro E2E flows, and Phase 4 `/gate`) next in fresh chat.
- **Done:**
  - `a92c4e0` Phase 4 Task 1 (`@juvaru/core`): `insights.ts` (category breakdown, monthly spend trend series, subscription detector, daily digest batcher) and `reports.ts` (RFC-4180 CSV + PDF 1.4 employer reimbursement reports).
  - `dd72e90` Phase 4 Task 2 (`supabase/` & `localDb.ts`): `20261208000004_phase4_insights_modes.sql` (`group_mode` household/trip + `trip_currency`, forced-RLS `user_preferences`), `rls_and_ledger_test.sql`, and SQLCipher `localDb` helpers (`test:db` PASS).
  - Phase 4 Task 3 (current commit): Kotlin `NotificationParser.parseReceiptTotalOnly`, `JuvaruNotificationListenerService` Daily Digest Mode + `WearableExtender` quick actions (`Personal`/`Share`/`Ignore`), `JuvaruCaptureModule`/`juvaruCapture.ts` bridge, and Phase 4 `EN`/`FR` `i18n` (`lint`, `typecheck`, `38/38` Vitest, `:juvaru-capture:testDebugUnitTest` PASS).
- **Next 2 Tasks:**
  1. Phase 4 Task 4: Wire Phase 4 UI features into `apps/mobile` (`PersonalSpacesScreen` / new `InsightsScreen` with category bar charts, monthly trends, subscription tracker, and CSV/PDF employer reimbursement export; `GroupsScreen` Household/Trip mode picker + trip summary; `SettingsScreen` / `HomeScreen` Daily Digest Mode toggle + Wear OS status + Android total-only receipt scan via `CaptureHealthScreen`) using `@juvaru/ui` tokens & `EN`/`FR` `i18n`, plus Phase 4 Maestro flow(s) in `.maestro/`.
  2. Phase 4 Task 5 (`/gate`): Run `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:db`, `:juvaru-capture:testDebugUnitTest :app:assembleDebug`, instrumentation tests (`3/3`), and full `scripts/e2e.ps1`; update `docs/GATE_REPORT.md`, `docs/ROADMAP.md`, `docs/HANDOFF.md`, tag `phase-4-done`, and push.
- **Exact Commands:**
  - `npm run lint; npm run typecheck; npm run test`
  - `npm run test:db` (ensure Machine+User `PATH` includes DockerDesktop `bin`, then `npx supabase stop --no-backup` before running `scripts/e2e.ps1`)
  - `cd apps/mobile/android && .\gradlew.bat :juvaru-capture:testDebugUnitTest :app:assembleDebug --no-daemon`
  - `powershell -NoProfile -ExecutionPolicy Bypass -File ./scripts/e2e.ps1`
- **Human To-Do:** Start a fresh chat and paste the checkpoint prompt below.

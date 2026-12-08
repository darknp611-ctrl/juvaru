# Progress Log

## 2026-12-08 — Environment Setup & Step 0 Scaffold
- Verified all 15 environment checks via `scripts/verify-setup.ps1` (Windows `AMD64`, Git, `gh`, Node `v26.14.0`, JDK `17.0.21.1`, Android SDK/Studio, Docker `4.102.0`, Supabase CLI `3.5.0`, Maestro `2.13.0`, `juvaru_test` API 34 AVD).
- Created project rules, workflows, docs, and private repo `darknp611-ctrl/juvaru`.
- Scaffolded monorepo (`apps/mobile`, `packages/core`, `supabase/`, CI workflow, `.env.example`); passed lint, typecheck, unit tests, and DB smoke tests.

## 2026-12-08 — Phase 0 Capture PoC & Gate
- Built `tests/fixtures/notifications/corpus.json` (24 synthetic fixtures: EN/FR wallets, banks, refunds, reversals, promos, OTPs, declined, unallowlisted) and `@juvaru/core` parser/dedup/state machine (`24/24` = 100% accuracy, 0 false positives).
- Implemented native Kotlin module `apps/mobile/modules/juvaru-capture` (`JuvaruNotificationListenerService`, `CaptureStore` SQLite without raw text, `NotificationParser`, `JuvaruQuickActionReceiver`, debug-only `com.android.shell` allowlist toggle) + Expo config plugin `apps/mobile/plugins/withJuvaruCapture.js` + Pending Inbox UI in `apps/mobile/App.tsx`.
- Built standalone `app-debug.apk` (`debuggableVariants = []`), passed Kotlin unit tests, passed Android instrumentation tests (`2/2` module + `1/1` app headless listener), and passed Maestro E2E (`2/2` flows via `scripts/e2e.ps1`).
- Wrote `docs/IOS_POC_PLAN.md`, `docs/POC_RESULTS.md`, `docs/MANUAL_TEST_CHECKLIST.md`, and `docs/GATE_REPORT.md`; tagged `phase-0-done`.

## 2026-12-08 — Resume Audit, CI Repair, Rule Merge & Editable Design System
- Created safety snapshot `pre-resume-snapshot` (`ee90af3`) and `docs/AUDIT_REPORT.md`.
- Repaired GitHub Actions CI `android-debug-apk` (`5b909e0` — run `48109253600` passed and uploaded `juvaru-debug-apk`) and added Samsung Auto Blocker / Play Protect steps to `docs/MANUAL_TEST_CHECKLIST.md`.
- Merged `DESIGN.md` & safety rules into `AGENTS.md`; added `docs/BLOCKERS.md` and `docs/DESIGN.md`.
- Built editable design system: `design/tokens.json`, `scripts/build-tokens.mjs` (`npm run design:build`), `@juvaru/ui` (10 components + `ThemeProvider` + dev-only `DesignPlayground`), token ESLint/Vitest checks, migrated `apps/mobile/App.tsx`, and added `.maestro/theme_smoke.yaml`.
- Rebuilt `app-debug.apk` locally with `CMAKE_OBJECT_PATH_MAX=160`; `lint`, `typecheck`, `9/9` Vitest tests, and `test:db` passed. Logged post-migration emulator boot timeout under low free RAM (`0.82 GB`) in `docs/BLOCKERS.md`.

## 2026-12-08 — Phase 1 Task 1: DB Schema, Append-Only Ledger & RLS
- Added `supabase/migrations/20261208000002_phase1_foundation.sql` (`profiles`, `friends`, `groups`, `group_members`, append-only `ledger_entries` & `audit_log`, `personal_spaces`, `personal_entries`, `consent_records`, `delete_and_anonymize_account`, forced RLS + `REVOKE UPDATE/DELETE` + mutation trigger).
- Added `supabase/tests/rls_and_ledger_test.sql` and verified `npm run test:db` passes on local Supabase Postgres 17.

## 2026-12-08 — Phase 1 Task 2: Pure TS Splits, Balances & Sync Outbox
- Implemented `packages/core/src/splits.ts` (all 6 split types: `equal`, `exact`, `percent`, `shares`, `adjustment`, `manual_itemized` with deterministic remainder assignment), `packages/core/src/ledger.ts` (append-only resolution, shared friend/group balances, `simplifyDebts`, `createRefundReversalEntry`), and `packages/core/src/sync.ts` (offline outbox queue, idempotent retries, version conflict detection).
- Added property-based & unit tests (`splits.test.ts`, `sync.test.ts`); `lint`, `typecheck`, and 16/16 Vitest tests pass.

## 2026-12-08 — Post-Migration E2E Verification & Playground Android Fix
- Stopped local Supabase (`npx supabase stop` with Docker Desktop `bin` on `PATH`), unblocking `juvaru_test` cold boot (`BLOCKER-1` resolved).
- Fixed two `theme_smoke` failures in `apps/mobile/App.tsx`: gated Design Playground on `__DEV__ || isDebug` (so standalone `app-debug.apk` with `debuggableVariants = []` exposes it while release builds hide it) and added Android `StatusBar.currentHeight` top padding + token bottom padding to `styles.safe` so header/footer controls do not sit under system bars.
- Updated `docs/DESIGN.md`, verified `npm run lint`, `npm run typecheck`, `npm run test` (`9/9`), rebuilt `app-debug.apk`, and passed `scripts/e2e.ps1` (`3/3` Maestro flows: `capture_smoke`, `smoke_settings`, `theme_smoke`).

## 2026-12-08 — Phase 1 Task 3: Keystore-Backed SQLCipher DB, Auth & Outbox Sync + Checkpoint
- Installed `expo-sqlite`, `expo-secure-store`, and `@supabase/supabase-js` in `apps/mobile`; enabled SQLCipher and SecureStore plugins in `apps/mobile/app.json`.
- Added `generateRandomHexKey()` (`java.security.SecureRandom`) in `JuvaruCaptureModule.kt` / `juvaruCapture.ts`, `apps/mobile/src/data/keystore.ts`, encrypted SQLCipher `localDb.ts`, `supabaseClient.ts` (auth + outbox RPC/insert client), and `apps/mobile/src/data/__tests__/offlineSync.test.ts`, plus static `service_role` guard in `packages/ui/src/__tests__/tokens.test.ts`.
- Verified `npm run lint`, `npm run typecheck`, `npm run test` (`6 files / 18 tests`), `npm run test:db` (`DB tests PASSED`), `npx expo prebuild --platform android --clean`, and `./gradlew :juvaru-capture:testDebugUnitTest :app:assembleDebug --no-daemon` (`BUILD SUCCESSFUL`).

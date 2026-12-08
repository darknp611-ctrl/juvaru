# Phase 1 Gate Report

- **Date:** 2026-12-08
- **Tag:** `phase-1-done`
- **Target:** Phase 1 Core Product — DB/RLS, Pure TS Split & Sync Engine, Keystore-backed SQLCipher Local DB, Full UI Screens (`@juvaru/ui`), and Phase 1 Maestro E2E Suite

## Pass / Fail by Layer
| Layer | Command | Status | Details |
| :--- | :--- | :--- | :--- |
| **Lint** | `npm run lint` | **PASS** | ESLint clean across `packages/core`, `packages/ui`, and `apps/mobile` (enforcing no UI imports in `@juvaru/core`, no hardcoded hex colors, no magic `fontSize` literals) |
| **Typecheck** | `npm run typecheck` | **PASS** | `tsc --noEmit` clean in `@juvaru/mobile`, `@juvaru/core`, and `@juvaru/ui` |
| **Unit, Corpus, Token & Sync Tests** | `npm run test` | **PASS** | 7 files / 22 Vitest tests passed (`money.test.ts`, `capture.test.ts`, `splits.test.ts`, `sync.test.ts`, `tokens.test.ts`, `offlineSync.test.ts`, `formatting.test.ts`) |
| **DB / Migration / RLS Tests** | `npm run test:db` | **PASS** | `20261208000001_phase0_health.sql`, `20261208000002_phase1_foundation.sql`, `db_smoke_test.sql`, and `rls_and_ledger_test.sql` passed on local Supabase Postgres 17 |
| **Android Unit & Debug APK Build** | `.\gradlew.bat :juvaru-capture:testDebugUnitTest :app:assembleDebug --no-daemon` | **PASS** | Kotlin unit tests + Metro JS bundle (3016 modules) + standalone `app-debug.apk` succeeded |
| **Android Instrumentation** | `.\gradlew.bat :juvaru-capture:connectedDebugAndroidTest :app:connectedDebugAndroidTest --no-daemon` | **PASS** | 3/3 instrumentation tests passed on `juvaru_test` (`CaptureInstrumentationTest` 2/2 + `NotificationCaptureAppTest` 1/1) |
| **Maestro E2E (`juvaru_test`)** | `powershell -ExecutionPolicy Bypass -File scripts/e2e.ps1` | **PASS** | **6 / 6 flows passed in 4m 31s** (see table below) |

## Maestro E2E Flows (`juvaru_test`)
| Flow | Tag(s) | Status | Duration | Verified Scope |
| :--- | :--- | :--- | :--- | :--- |
| `.maestro/capture_smoke.yaml` | `capture` | **PASS** | 21s | Live `adb cmd notification post` capture -> Pending Inbox -> `Personal` decision |
| `.maestro/phase1_navigation_smoke.yaml` | `smoke` | **PASS** | 42s | All 5 tabs (`Home`, `Groups`, `Friends`, `Personal`, `Settings`) + `CaptureOnboarding` + `Auth` navigation |
| `.maestro/phase1_personal_and_privacy.yaml` | `full` | **PASS** | 1m 6s | Reimbursable personal entry, month-end closing record, and JSON data export |
| `.maestro/phase1_splits_and_ledger.yaml` | `full` | **PASS** | 1m 37s | Group creation, `AddExpense` equal split, `simplifyDebts`, `ExpenseDetail` append-only comment, and `SettleUp` |
| `.maestro/smoke_settings.yaml` | — | **PASS** | 11s | Emulator system settings sanity check |
| `.maestro/theme_smoke.yaml` | `smoke` | **PASS** | 33s | Dark/light theme switching and dev-only `DesignPlayground` open/close |

## Parser Accuracy on Fixture Corpus
- **24 / 24 (100%)** synthetic fixtures in `tests/fixtures/notifications/corpus.json` parsed accurately (`9/9` negative samples — promos, OTPs, declined, unallowlisted — rejected with **0 false positives**).

## What Could NOT Be Verified
- **Real physical Samsung phone test (locked screen, app closed, One UI battery restriction, Samsung/Google Wallet real payloads):** Requires human execution via `docs/MANUAL_TEST_CHECKLIST.md` (no USB cable / physical device attached in automated harness).
- **Live remote Supabase project auth & multi-device sync:** Local Postgres RLS/append-only triggers (`rls_and_ledger_test.sql`) and client outbox reconciliation (`sync.test.ts`, `offlineSync.test.ts`) are verified, while live hosted Supabase auth/sync awaits `EXPO_PUBLIC_SUPABASE_URL` & `EXPO_PUBLIC_SUPABASE_ANON_KEY` in a configured project environment.
- **Real closed-beta user metrics** (wrong-split rate and missed-capture rate across real users): Planned for Phase 1 closed beta rollout after human physical-device verification.
- **iOS build & App Intents / Shortcuts capture:** Deferred to Phase 3 (`docs/IOS_POC_PLAN.md`; Windows build host).

## Honest Risks
1. **Remote Supabase configuration:** The mobile app runs local-first cleanly without env vars, but live cloud sign-in/outbox push requires provisioning a Supabase project with `20261208000001` & `20261208000002` applied and configuring `EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
2. **Signed remote parser config (Phase 1 -> Phase 2 hardening):** Current capture patterns run on-device in Kotlin (`NotificationParser.kt`) and TypeScript (`packages/core/src/capture.ts`); remote signed template updates (`Ed25519` signature verification) should be finalized before wide public wallet format drift.
3. **Host RAM contention during local testing:** Running Docker/Supabase and the Android emulator simultaneously on this 7.9 GB RAM host causes emulator boot timeouts; always run `npx supabase stop --no-backup` before `scripts/e2e.ps1`.
4. **Notification payload drift:** Real-world Samsung Wallet, Google Wallet, and banking notification wording varies by locale/issuer and requires verification via `docs/MANUAL_TEST_CHECKLIST.md` and beta telemetry.

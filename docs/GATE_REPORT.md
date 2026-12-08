# Phase 2 Gate Report

- **Date:** 2026-12-08
- **Tag:** `phase-2-done`
- **Target:** Phase 2 Public Android Launch — Multi-Currency (`BigInt` rates), Monthly Budgets & Carry-Forward, Recurring Expenses, On-Device Merchant Rules/Suggestions, Splitwise CSV Import, Read-Only Balance Share Links, Kotlin RFC 8032 `Ed25519` Signed Config Verifier, EN/FR i18n, Privacy Policy & Play Store Declarations, and Phase 2 Maestro E2E Suite

## Pass / Fail by Layer
| Layer | Command | Status | Details |
| :--- | :--- | :--- | :--- |
| **Lint** | `npm run lint` | **PASS** | ESLint clean across `packages/core`, `packages/ui`, and `apps/mobile` (enforcing no UI imports in `@juvaru/core`, no hardcoded hex colors, no magic `fontSize` literals) |
| **Typecheck** | `npm run typecheck` | **PASS** | `tsc --noEmit` clean in `@juvaru/mobile`, `@juvaru/core`, and `@juvaru/ui` |
| **Unit, Corpus, Token, i18n & Phase 2 Core Tests** | `npm run test` | **PASS** | 9 files / 30 Vitest tests passed (`money`, `splits`, `capture`, `sync`, `phase2`, `tokens`, `offlineSync`, `formatting`, `i18n`) |
| **DB / Migration / RLS Tests** | `npm run test:db` | **PASS** | `20261208000001_phase0_health.sql`, `20261208000002_phase1_foundation.sql`, `20261208000003_phase2_launch.sql`, `db_smoke_test.sql`, and `rls_and_ledger_test.sql` passed on local Supabase Postgres 17 |
| **Android Unit & Debug APK Build** | `.\gradlew.bat :juvaru-capture:testDebugUnitTest :app:assembleDebug --no-daemon` | **PASS** | Kotlin unit tests (including `Ed25519Verifier` + `SignedConfigManager` vector/tamper/rollback tests) + Metro JS bundle (3024 modules) + `app-debug.apk` succeeded |
| **Android Instrumentation** | `.\gradlew.bat :juvaru-capture:connectedDebugAndroidTest :app:connectedDebugAndroidTest --no-daemon` | **PASS** | 3/3 instrumentation tests passed on `juvaru_test` (`CaptureInstrumentationTest` 2/2 + `NotificationCaptureAppTest` 1/1) |
| **Maestro E2E (`juvaru_test`)** | `powershell -NoProfile -ExecutionPolicy Bypass -File ./scripts/e2e.ps1` | **PASS** | **8 / 8 flows passed in 9m 32s** (see table below) |

## Maestro E2E Flows (`juvaru_test`)
| Flow | Tag(s) | Status | Duration | Verified Scope |
| :--- | :--- | :--- | :--- | :--- |
| `.maestro/capture_smoke.yaml` | `capture` | **PASS** | 18s | Live `adb cmd notification post` capture -> Pending Inbox -> `Personal` decision |
| `.maestro/phase1_navigation_smoke.yaml` | `smoke` | **PASS** | 42s | All 5 tabs + `CaptureOnboarding` + `Auth` navigation |
| `.maestro/phase1_personal_and_privacy.yaml` | `full` | **PASS** | 1m 4s | Reimbursable personal entry, month-end closing record, and JSON data export |
| `.maestro/phase1_splits_and_ledger.yaml` | `full` | **PASS** | 1m 51s | Group creation, `AddExpense` equal split, `simplifyDebts`, `ExpenseDetail` comment, and `SettleUp` |
| `.maestro/phase2_budgets_recurring.yaml` | `full`, `phase2` | **PASS** | 3m 16s | Monthly budget over-limit badge, carry-forward reimbursement clearing, EUR -> USD `BigInt` rate conversion, monthly recurring schedule creation, and read-only balance link creation/revocation |
| `.maestro/phase2_import_i18n.yaml` | `full`, `phase2` | **PASS** | 1m 30s | Splitwise CSV sample import into group ledger, `EN` <-> `FR` language switch, and in-app Privacy Policy modal |
| `.maestro/smoke_settings.yaml` | — | **PASS** | 16s | Emulator system settings sanity check |
| `.maestro/theme_smoke.yaml` | `smoke` | **PASS** | 34s | Dark/light theme switching and dev-only `DesignPlayground` open/close |

## Parser Accuracy on Fixture Corpus
- **24 / 24 (100%)** synthetic fixtures in `tests/fixtures/notifications/corpus.json` parsed accurately (`9/9` negative samples — promos, OTPs, declined, unallowlisted — rejected with **0 false positives**).

## What Could NOT Be Verified
- **Real physical Android phone test (locked screen, app closed, One UI battery restriction, real Samsung/Google Wallet payloads):** Requires human execution via `docs/MANUAL_TEST_CHECKLIST.md` (no physical device attached).
- **Live remote Supabase project auth & sync:** Local Postgres RLS/append-only triggers (`rls_and_ledger_test.sql`) and client outbox reconciliation (`sync.test.ts`, `offlineSync.test.ts`) are verified; live hosted Supabase awaits `EXPO_PUBLIC_SUPABASE_URL` & `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- **Google Play Console submission & release signing:** `docs/PRIVACY_POLICY.md` and `docs/PLAY_STORE_DECLARATIONS.md` are prepared; live Play Console upload, signing keystore provisioning, and store review remain for human release steps.
- **iOS build & App Intents / Shortcuts capture:** Deferred to Phase 3 (`docs/IOS_POC_PLAN.md`; Windows build host).

## Honest Risks
1. **Remote Supabase configuration & production key provisioning:** Live cloud sync and read-only balance share links require a hosted Supabase project with migrations `000001`–`000003` applied and `EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` configured.
2. **Real-world wallet notification drift:** Live Samsung Wallet, Google Wallet, and banking notification wording across locales/issuers requires human verification via `docs/MANUAL_TEST_CHECKLIST.md`; signed remote parser updates (`Ed25519Verifier.kt`) are now in place to mitigate drift post-launch.
3. **Host RAM contention during local testing:** Running Docker/Supabase and the Android emulator concurrently on a 7.9 GB RAM host causes emulator boot timeouts; always run `npx supabase stop --no-backup` before `scripts/e2e.ps1`.

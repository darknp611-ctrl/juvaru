# Phase 0 Gate Report

- **Date:** 2026-12-08
- **Tag:** `phase-0-done`
- **Target:** Android Capture PoC, Fixture Corpus, Scaffold & CI

## Pass / Fail by Layer
| Layer | Command | Status | Details |
| :--- | :--- | :--- | :--- |
| **Lint** | `npm run lint` | PASS | ESLint clean across `packages/core` and `apps/mobile`; zero UI imports in `packages/core` |
| **Typecheck** | `npm run typecheck` | PASS | `tsc --noEmit` clean in `@juvaru/core` and `@juvaru/mobile` |
| **Unit & Property Tests** | `npm run test` | PASS | 7/7 Vitest tests passed (money `fast-check` properties, 24/24 corpus accuracy, state machine) |
| **DB / Migration Tests** | `npm run test:db` | PASS | `20261208000001_phase0_health.sql` & `db_smoke_test.sql` passed on local Supabase Postgres 17 |
| **Kotlin JVM Unit Tests** | `./gradlew :juvaru-capture:testDebugUnitTest` | PASS | `NotificationParserTest` passed |
| **Android Instrumentation** | `./gradlew :juvaru-capture:connectedDebugAndroidTest :app:connectedDebugAndroidTest` | PASS | 2/2 `:juvaru-capture` tests + 1/1 `:app` headless listener + quick-action test passed on `juvaru_test` |
| **Maestro E2E (`juvaru_test`)** | `powershell -File scripts/e2e.ps1` | PASS | 2/2 flows passed (`capture_smoke` 35s, `smoke_settings` 26s) |
| **Security Checks** | `git status` / grep checks | PASS | No secrets or `.env` in git; no service-role key in `apps/mobile`; SQLite schema has no raw text columns |

## Parser Accuracy on Fixture Corpus
- **24 / 24 (100%)** synthetic fixtures parsed accurately (`9/9` negative samples rejected with **0 false positives**).

## What Could NOT Be Verified
- Live production Samsung Wallet, Google Wallet, and banking app notification payloads (synthetic corpus only in Phase 0).
- Samsung One UI *Allow restricted settings*, background battery optimization, and real locked-phone NFC tap-to-pay capture (manual checklist written in `docs/MANUAL_TEST_CHECKLIST.md`).
- iOS App Intents / Shortcuts capture (Windows machine; no macOS/Xcode build; planned in `docs/IOS_POC_PLAN.md`).
- GitHub Actions remote runner status (verified locally; remote run triggers upon pushing `phase-0-done`).

## Honest Risks
1. **Notification phrasing drift:** Real bank/wallet apps vary wording by region, OS language, and app update; Phase 1 must support remotely updatable, signed parser templates.
2. **OEM background restriction:** Samsung One UI aggressive battery saving can sever `NotificationListenerService` unless the user sets Battery to *Unrestricted* and grants *Restricted settings*.
3. **Host RAM contention:** Running Docker + local Supabase alongside the Android emulator on an 8 GB Windows machine leaves tight free RAM (~1.2 GB); closing the emulator or stopping Supabase between tasks avoids slowdowns.

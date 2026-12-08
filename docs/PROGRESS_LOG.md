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

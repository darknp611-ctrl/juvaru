# Handoff
- **Phase:** Phase 1 COMPLETE (`phase-1-done` gate passed; awaiting human approval + physical Samsung phone verification via `docs/MANUAL_TEST_CHECKLIST.md`).
- **Done:**
  - `3bcfd54` Phase 1 Task 1: DB schema, append-only `ledger_entries` & `audit_log`, forced RLS, `rls_and_ledger_test.sql`.
  - `f90d1cc` Phase 1 Task 2: Pure TS splits (all 6 modes), balances, `simplifyDebts`, refund reversal, outbox sync engine in `@juvaru/core`.
  - `34e0c87` Phase 1 Task 3: Keystore-backed SQLCipher local DB, Supabase auth/outbox client, `service_role` guard.
  - Phase 1 Task 4 & 5 & `/gate`: Wired all 10 Phase 1 screens (`Home`, `Groups`, `Friends`, `AddExpense` with all 6 splits, `ExpenseDetail`, `SettleUp`, `PersonalSpaces`, `Settings`, `Auth`, `CaptureOnboarding`) using `@juvaru/ui` tokens; added pure formatting/monthly total helpers & tests (`22/22` Vitest); added 3 Phase 1 Maestro flows (`6/6` passed in `4m 31s`); verified `3/3` Android instrumentation tests and `npm run test:db`; updated `docs/GATE_REPORT.md`, `docs/MANUAL_TEST_CHECKLIST.md`, `docs/ROADMAP.md`, and `docs/PROGRESS_LOG.md`.
- **Next 3 Tasks (after human `/gate` approval):**
  1. Human verifies `juvaru-debug-apk` from CI on physical Samsung phone using `docs/MANUAL_TEST_CHECKLIST.md`.
  2. Begin Phase 2: public Android launch features (signed remote parser config `Ed25519`, recurring expenses, Splitwise import, read-only balance links, French localization, Play declarations).
  3. Set up hosted Supabase project env vars for live multi-device sync testing.
- **Exact Commands:**
  - Code + DB checks: `npm run lint && npm run typecheck && npm run test` and (with Supabase running) `npm run test:db`
  - Android build (set `$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"` if unset): `cd apps/mobile/android && .\gradlew.bat :juvaru-capture:testDebugUnitTest :app:assembleDebug --no-daemon`
  - Emulator E2E (always run `npx supabase stop --no-backup` first to free RAM on this 7.9 GB machine): `powershell -ExecutionPolicy Bypass -File scripts/e2e.ps1`
- **Human To-Do:** Review `docs/GATE_REPORT.md`, run `docs/MANUAL_TEST_CHECKLIST.md` on your Samsung phone using the CI `juvaru-debug-apk` artifact, and approve moving to Phase 2.

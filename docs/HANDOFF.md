# Handoff
- **Phase:** Phase 1 — Foundation Tasks 1–3 DONE (`/checkpoint`); UI screens & `/gate` next in fresh chat.
- **Done:**
  - `3bcfd54` Phase 1 Task 1: DB schema (`profiles`, `friends`, `groups`, `group_members`, append-only `ledger_entries` & `audit_log`, `personal_spaces`, `personal_entries`, `consent_records`, `delete_and_anonymize_account`), forced RLS, and `supabase/tests/rls_and_ledger_test.sql` (`npm run test:db` PASS).
  - `f90d1cc` Phase 1 Task 2: Pure TS splits (`equal`, `exact`, `percent`, `shares`, `adjustment`, `manual_itemized`), balances, `simplifyDebts`, refund reversal, and outbox sync engine in `@juvaru/core`.
  - Task 3 (current commit): Keystore-backed SQLCipher local DB (`apps/mobile/src/data/keystore.ts`, `localDb.ts`), Supabase auth/outbox client (`supabaseClient.ts`), `JuvaruCaptureModule.generateRandomHexKey()`, offline sync tests, and static `service_role` secret guard (`lint`, `typecheck`, `18/18` Vitest, `test:db`, and clean Android prebuild + `:juvaru-capture:testDebugUnitTest :app:assembleDebug` PASS).
- **Next 3 Tasks:**
  1. Phase 1 Task 4: Wire Auth, Capture Onboarding, Home (Capture-first inbox -> Confirm/Share), Groups, Add Expense (all 6 splits), Friends, Settle Up, Personal Spaces, and Settings screens in `apps/mobile` using `@juvaru/ui` tokens/components and `localDb`/`supabaseClient`.
  2. Phase 1 Task 5: Write Phase 1 Maestro E2E flows (`smoke` + `full` tags) covering offline capture/split/sync/privacy flows and run `scripts/e2e.ps1`.
  3. Run Phase 1 `/gate` (`lint`, `typecheck`, `test`, `test:db`, `app-debug.apk`, `scripts/e2e.ps1`), update `docs/GATE_REPORT.md` & `docs/ROADMAP.md`, and push `phase-1-done` tag.
- **Exact Commands:**
  - Code + DB checks: `npm run lint && npm run typecheck && npm run test` and (with Supabase running) `npm run test:db`
  - Android build (set `$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"` if unset): `cd apps/mobile/android && .\gradlew.bat :juvaru-capture:testDebugUnitTest :app:assembleDebug --no-daemon`
  - Emulator E2E (always run `npx supabase stop --no-backup` first to free RAM on this 7.9 GB machine): `powershell -ExecutionPolicy Bypass -File scripts/e2e.ps1`
- **Human To-Do:** Start a fresh chat and paste the checkpoint prompt below.

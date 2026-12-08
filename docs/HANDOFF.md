# Handoff
- **Phase:** Phase 2 (Public Android Launch) — Tasks 1–3 DONE (`/checkpoint`); Tasks 4–6 (UI wiring, Policy/Play docs, E2E & `/gate`) next in fresh chat.
- **Done:**
  - `52fb76c` Phase 2 Task 1 (`@juvaru/core`): multi-currency BigInt conversion + zero-sum balances, `personal.ts` budgets & carry-forward, `merchantRules.ts`, `recurring.ts`, `importSplitwise.ts`, `Ed25519` `signedConfig.ts`.
  - `468e8b0` Phase 2 Task 2 (`supabase/` & `src/data/`): `20261208000003_phase2_launch.sql`, `rls_and_ledger_test.sql`, SQLCipher `localDb.ts` & `supabaseClient.ts` support for budgets, recurring rules, merchant rules, read-only balance share links, locale, and full export/anonymization (`test:db` PASS).
  - Phase 2 Task 3 (current commit): Pure Kotlin `Ed25519Verifier.kt` + `SignedConfigManager.kt` + native bridge, and `apps/mobile/src/i18n` (`en`/`fr`) dictionary (`lint`, `typecheck`, `30/30` Vitest, `:juvaru-capture:testDebugUnitTest` PASS).
- **Next 3 Tasks:**
  1. Phase 2 Task 4: Wire Phase 2 UI features into `apps/mobile` using `@juvaru/ui` tokens & `i18n` (`PersonalSpacesScreen`: budgets, carry-forward summary, reimbursement clearing; `AddExpenseScreen`/`GroupsScreen`/`HomeScreen`: multi-currency rate conversion, recurring schedules, on-device merchant suggestions, read-only balance share links, Splitwise CSV import; `SettingsScreen`: `EN`/`FR` language switcher, in-app Privacy Policy modal).
  2. Phase 2 Task 5: Write `docs/PRIVACY_POLICY.md` and `docs/PLAY_STORE_DECLARATIONS.md`, plus Phase 2 Maestro E2E flows (`.maestro/phase2_budgets_recurring.yaml`, `.maestro/phase2_import_i18n.yaml`).
  3. Phase 2 Task 6 (`/gate`): Run `lint`, `typecheck`, `test`, `test:db`, `app-debug.apk`, Android instrumentation (`3/3`), and full `scripts/e2e.ps1`; update `docs/GATE_REPORT.md` & `docs/ROADMAP.md`, tag `phase-2-done`, push.
- **Exact Commands:**
  - `npm run lint && npm run typecheck && npm run test`
  - `npm run test:db` (load Machine+User `PATH` so `docker` resolves, then `npx supabase stop --no-backup` before running `scripts/e2e.ps1`)
  - `cd apps/mobile/android && .\gradlew.bat :juvaru-capture:testDebugUnitTest :app:assembleDebug --no-daemon`
- **Human To-Do:** Start a fresh chat and paste the checkpoint prompt below.

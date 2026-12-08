# Handoff
- **Phase:** Phase 2 (Public Android Launch) — CORE COMPLETE (`phase-2-done`). Ready for human Gate review before Phase 3 (iOS).
- **Done:**
  - `52fb76c` Phase 2 Task 1 (`@juvaru/core`): multi-currency `BigInt` conversion + zero-sum balances, `personal.ts` budgets & carry-forward, `merchantRules.ts`, `recurring.ts`, `importSplitwise.ts`, `Ed25519` `signedConfig.ts`.
  - `468e8b0` Phase 2 Task 2 (`supabase/` & `src/data/`): `20261208000003_phase2_launch.sql`, `rls_and_ledger_test.sql`, SQLCipher `localDb.ts` & `supabaseClient.ts` support for budgets, recurring rules, merchant rules, read-only balance share links, locale, and full export/anonymization.
  - `c56d0a2` Phase 2 Task 3: Kotlin RFC 8032 `Ed25519Verifier.kt` + `SignedConfigManager.kt` + native bridge, and `apps/mobile/src/i18n` (`en`/`fr`) dictionary.
  - Phase 2 Tasks 4–6 & `/gate` (current commit, tagged `phase-2-done`): Wired Phase 2 UI screens with `@juvaru/ui` tokens & `i18n`, wrote `docs/PRIVACY_POLICY.md` & `docs/PLAY_STORE_DECLARATIONS.md`, added `.maestro/phase2_budgets_recurring.yaml` & `.maestro/phase2_import_i18n.yaml`, and passed full Phase 2 gate (`lint`, `typecheck`, `30/30` Vitest, `test:db`, Kotlin unit + `app-debug.apk`, `3/3` Android instrumentation, `8/8` Maestro E2E flows).
- **Next 3 Tasks (after human approval of Phase 2 Gate):**
  1. Human verification on a physical Android device via `docs/MANUAL_TEST_CHECKLIST.md` + Play Console submission using `docs/PLAY_STORE_DECLARATIONS.md` and `docs/PRIVACY_POLICY.md`.
  2. Phase 3 Task 1 (iOS): Read `docs/IOS_POC_PLAN.md` and scaffold iOS App Intents, Shortcuts templates, guided setup, and share-sheet import on macOS build host.
  3. Phase 3 Task 2 (iOS): Implement Apple Vision total-only receipt scan, Lock Screen widget / Action Button triggers, and capture-health diagnostics screen.
- **Exact Commands:**
  - `npm run lint; npm run typecheck; npm run test`
  - `npx supabase start; npm run test:db; npx supabase stop --no-backup`
  - `powershell -NoProfile -ExecutionPolicy Bypass -File ./scripts/e2e.ps1`
- **Human To-Do:** Review `docs/GATE_REPORT.md` and approve Phase 2 Gate before starting Phase 3; complete physical-device checks in `docs/MANUAL_TEST_CHECKLIST.md` and Play Console declarations.

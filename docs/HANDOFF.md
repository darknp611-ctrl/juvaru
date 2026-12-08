# Handoff
- **Phase:** Phase 2 (Public Android Launch) — Task 1 DONE; starting Task 2 (DB schema/RLS + encrypted client storage).
- **Done:**
  - Phase 0 (`phase-0-done`) & Phase 1 (`phase-1-done`).
  - Phase 2 Task 1 (`@juvaru/core`): multi-currency BigInt conversion + zero-sum `computeConvertedNetBalances`, `personal.ts` budgets & carry-forward, `merchantRules.ts`, `recurring.ts`, `importSplitwise.ts`, and `Ed25519` `signedConfig.ts` (`lint`, `typecheck`, `29/29` Vitest tests PASS).
- **Next 3 Tasks:**
  1. Phase 2 Task 2: `supabase/migrations/20261208000003_phase2_launch.sql` (budgets, recurring, merchant rules, read-only balance share links + RPC, updated anonymize RPC) + `rls_and_ledger_test.sql` + `localDb.ts` & `supabaseClient.ts` storage.
  2. Phase 2 Task 3: Kotlin `Ed25519Verifier` + remote signed parser cache in `juvaru-capture`, `en`/`fr` i18n dictionary + tests, then `/checkpoint`.
  3. Phase 2 Tasks 4–6 (after checkpoint): Phase 2 UI screens (budgets/carry-forward/multi-currency/recurring/merchant suggestions/read-only links/Splitwise CSV import/FR switcher/in-app privacy), `PRIVACY_POLICY.md` & `PLAY_STORE_DECLARATIONS.md`, Phase 2 Maestro flows, and Phase 2 `/gate`.
- **Exact Commands:**
  - `npm run lint && npm run typecheck && npm run test`
  - `npm run test:db` (requires local Supabase running; stop Supabase before `scripts/e2e.ps1`)
- **Human To-Do:** Real Samsung phone verification via `docs/MANUAL_TEST_CHECKLIST.md` when ready.

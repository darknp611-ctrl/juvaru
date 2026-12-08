# Handoff
- **Phase:** Phase 2 (Public Android Launch) — Tasks 1 & 2 DONE; starting Task 3 (Kotlin Ed25519 signed parser verifier + EN/FR i18n dictionary + `/checkpoint`).
- **Done:**
  - `52fb76c` Phase 2 Task 1 (`@juvaru/core`): multi-currency BigInt conversion + zero-sum balances, budgets & carry-forward, merchant rules, recurring scheduler, Splitwise CSV importer, `Ed25519` `signedConfig.ts`.
  - Phase 2 Task 2 (current commit): `20261208000003_phase2_launch.sql`, updated `rls_and_ledger_test.sql`, and SQLCipher `localDb.ts` + `supabaseClient.ts` support for budgets, recurring rules, merchant rules, read-only balance share links, locale, and full export/anonymization (`lint`, `typecheck`, `29/29` Vitest, `test:db` PASS).
- **Next 3 Tasks:**
  1. Phase 2 Task 3: Kotlin `Ed25519` signed parser config verification + cached template store in `juvaru-capture`, `en`/`fr` i18n dictionary + unit tests, then `/checkpoint`.
  2. Phase 2 Task 4 (after checkpoint): Phase 2 UI screens (budgets/carry-forward/reimbursements, multi-currency, recurring, merchant suggestions, read-only links, Splitwise CSV import, FR switcher, in-app Privacy Policy).
  3. Phase 2 Tasks 5 & 6: `docs/PRIVACY_POLICY.md`, `docs/PLAY_STORE_DECLARATIONS.md`, Phase 2 Maestro flows, and Phase 2 `/gate`.
- **Exact Commands:**
  - `npm run lint && npm run typecheck && npm run test`
  - `npm run test:db` (load Machine+User PATH for `docker` and stop Supabase before `scripts/e2e.ps1`)
- **Human To-Do:** None yet.

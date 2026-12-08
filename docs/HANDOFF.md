# Handoff
- **Phase:** Phase 1 (Task 1 done; starting Task 2: Pure TS splits, balances, settlements, and sync outbox engine).
- **Done:**
  - Phase 0 complete (`phase-0-done`, `9540377`; human approved Phase 0 -> start Phase 1).
  - Task 1 (`supabase/migrations/20261208000002_phase1_foundation.sql`, `supabase/tests/rls_and_ledger_test.sql`): `npm run test:db` PASSED on local Supabase Postgres 17.
- **In Progress:** Phase 1 Task 2 (`packages/core` split/balance/settlement/outbox engine + property-based tests).
- **Next 3 Tasks:**
  1. Phase 1 Task 2: Pure TS splits (`equal`, `exact`, `percent`, `shares`, `adjustment`, `manual_itemized`), shared friend/group balance engine, simplified debts, append-only edits/deletes/settlements, sync outbox + property-based tests.
  2. Phase 1 Task 3: Supabase Auth, local SQLite store (Keystore-backed key), and outbox sync client (`apps/mobile`).
  3. `/checkpoint` after 3 completed tasks (then Phase 1 UI screens & Maestro flows in next chat).
- **Exact Commands:** `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:db`, `npx supabase stop` then `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\e2e.ps1`.
- **Human To-Do:** None yet.

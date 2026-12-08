# Handoff
- **Phase:** Phase 1 (Task 1 & Task 2 done; starting Task 3: Auth, local SQLite + Keystore key, and outbox sync client).
- **Done:**
  - `3bcfd54` Phase 1 Task 1: DB schema, append-only ledger, audit log, RLS policies & tests (`npm run test:db` PASS).
  - Current commit: Phase 1 Task 2: Pure TS splits, balances, simplified debts, refund reversal, and sync outbox (`lint`, `typecheck`, 16/16 Vitest tests PASS).
- **In Progress:** Phase 1 Task 3 (`@supabase/supabase-js`, `expo-secure-store` Keystore key, `expo-sqlite` local ledger + outbox sync runner).
- **Next 3 Tasks:**
  1. Complete Phase 1 Task 3 (Auth, Keystore-backed local SQLite schema, outbox sync client + tests), then run `/checkpoint`.
  2. Phase 1 Task 4: Auth, Capture Onboarding, Home (Capture-first), Groups, Add Expense, Friends, Settle Up, Personal Spaces, Settings screens using `@juvaru/ui`.
  3. Phase 1 Task 5: Full Maestro E2E flows (`smoke` + `full` tags) + `/gate`.
- **Exact Commands:** `npm run lint`, `npm run typecheck`, `npm run test`, `npm run test:db`.
- **Human To-Do:** None yet.

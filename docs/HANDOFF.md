# Handoff
- **Phase:** Phase 4 (Analytics, Subscriptions, Household/Trip Modes, Digest, Wear OS & Android Receipt Scan) — Task 1 DONE; starting Task 2 (DB schema/RLS + SQLCipher localDb extensions).
- **Done:**
  - `phase-0-done`, `phase-1-done`, `phase-2-done`, `phase-3-done`.
  - Phase 4 Task 1 (`@juvaru/core`): `insights.ts` (category breakdown, monthly trend series, subscription detector, digest batcher) and `reports.ts` (employer reimbursement RFC-4180 CSV + PDF 1.4 generator); `lint`, `typecheck`, `38/38` Vitest PASS.
- **Next Tasks:**
  1. Phase 4 Task 2: `supabase/migrations/20261208000004_phase4_insights_modes.sql` (`group_mode` household/trip columns, digest settings) + `rls_and_ledger_test.sql` + `localDb.ts` & `supabaseClient.ts`.
  2. Phase 4 Task 3: Kotlin native Android total-only receipt scan (`parseTotalOnlyReceiptText`), Wear OS quick-tagging broadcast receiver (`JuvaruWearTagReceiver`), digest mode notification suppression, and `EN`/`FR` `i18n` + `/checkpoint`.
  3. Phase 4 Tasks 4 & 5: UI screens (charts/insights, CSV/PDF reimbursement export, subscription tracker, household & trip modes, digest mode toggle, Android receipt scan), Maestro E2E flows, and Phase 4 `/gate`.
- **Exact Commands:**
  - `npm run lint; npm run typecheck; npm run test`
  - `npm run test:db` (load Machine+User `PATH` for `docker`, start Supabase, run tests, stop Supabase)
  - `powershell -NoProfile -ExecutionPolicy Bypass -File ./scripts/e2e.ps1`
- **Human To-Do:** None right now.

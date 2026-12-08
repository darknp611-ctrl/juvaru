# Handoff
- **Phase:** Phase 4 — Tasks 1 & 2 DONE; starting Task 3 (Kotlin digest mode, Wear OS quick-tagging, Android total-only receipt scan & `EN`/`FR` `i18n`, then `/checkpoint`).
- **Done:**
  - `a92c4e0` Phase 4 Task 1 (`@juvaru/core`): `insights.ts` (category breakdown, monthly trend series, subscription detector, digest batcher) and `reports.ts` (RFC-4180 CSV + PDF 1.4 employer reimbursement export).
  - Phase 4 Task 2 (current commit): `20261208000004_phase4_insights_modes.sql`, `rls_and_ledger_test.sql`, and `localDb.ts` (`group_mode`, `trip_currency`, `digest_settings`) (`lint`, `typecheck`, `38/38` Vitest, `test:db` PASS).
- **Next Tasks:**
  1. Phase 4 Task 3: Kotlin digest mode suppression, Wear OS quick-tagging handler, Android total-only receipt scan, and Phase 4 `EN`/`FR` `i18n`, followed by `/checkpoint`.
  2. Phase 4 Tasks 4 & 5: UI enhancements (`Insights` charts & subscriptions, CSV/PDF export, Household/Trip group modes, Digest toggle, Android receipt scan), Maestro E2E flows, and Phase 4 `/gate`.
- **Exact Commands:**
  - `npm run lint; npm run typecheck; npm run test`
  - `npm run test:db` (load Machine+User `PATH` for `docker`, start Supabase, run tests, stop Supabase)
  - `powershell -NoProfile -ExecutionPolicy Bypass -File ./scripts/e2e.ps1`
- **Human To-Do:** None yet.

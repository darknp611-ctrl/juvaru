# Handoff
- **Phase:** Phase 0 complete (`/gate` ready; awaiting human approval `"Approved Phase 0, start Phase 1"`).
- **Done:** Environment setup (`5d4fcb4`), project rules & docs + private repo (`b65da5c`), monorepo scaffold + CI (`1695c67`), Phase 0 Android capture PoC + fixture corpus + Maestro & instrumentation tests + Gate report (`phase-0-done`).
- **In Progress:** None (stopped at Phase 0 gate).
- **Next 3 Tasks (Phase 1, after approval):**
  1. Foundation: Supabase Auth, encrypted local SQLite schema (`SQLCipher` / Keystore key), outbox sync engine, append-only ledger + audit log + Postgres RLS tests.
  2. Core Sharing: friends, groups, all split types + `fast-check` rounding/balance tests, simplified debts, record-only settlements, comments/disputes.
  3. Capture Integration & Personal Spaces: integrate Phase 0 capture engine with signed remote parser templates, Pending Inbox -> expense confirmation flow, and basic personal spaces.
- **Commands:**
  - `npm run lint`
  - `npm run typecheck`
  - `npm run test`
  - `npm run test:db`
  - `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\e2e.ps1`
  - `cd apps\mobile\android && .\gradlew.bat :juvaru-capture:testDebugUnitTest :juvaru-capture:connectedDebugAndroidTest :app:connectedDebugAndroidTest --no-daemon`
- **Human To-Do:**
  1. Review `docs/GATE_REPORT.md` and `docs/POC_RESULTS.md`.
  2. Optionally run the real-phone checks in `docs/MANUAL_TEST_CHECKLIST.md` using the CI-built `juvaru-debug-apk` artifact.
  3. Reply **"Approved Phase 0, start Phase 1"** when ready to start Phase 1.

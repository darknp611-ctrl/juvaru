# Handoff
- **Phase:** Phase 0 (starting Android Capture PoC)
- **Done:** Environment setup (`5d4fcb4`), project rules & docs + private repo (`b65da5c`), monorepo scaffold + CI + `.env.example` (current commit).
- **In Progress:** None.
- **Next 3 Tasks:**
  1. Build Android headless Kotlin `NotificationListenerService` spike (allowlist, parser, dedup, quick actions, debug test-package allowlist toggle).
  2. Build notification parser fixture corpus (`tests/fixtures/notifications/`) and parser/dedup accuracy tests.
  3. Run Maestro + Android instrumentation E2E on `juvaru_test`, write `docs/IOS_POC_PLAN.md` and `docs/POC_RESULTS.md`, and run `/gate`.
- **Commands:**
  - `npm run lint`
  - `npm run typecheck`
  - `npm run test`
  - `npm run test:db`
  - `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\verify-setup.ps1`
- **Human To-Do:** None yet (waiting for Phase 0 `/gate` completion).

# Handoff
- **Phase:** Phase 3 (iPhone / Cross-Platform Capture) — IMPLEMENTED (`phase-3-done`; macOS Xcode build & physical iPhone verification pending). Ready for human Gate review before Phase 4 (or macOS iOS build).
- **Done:**
  - `phase-0-done`, `phase-1-done`, `phase-2-done` complete.
  - Phase 3 (`phase-3-done`): `@juvaru/core` `iosCapture.ts` + `phase3.test.ts` (`34/34` Vitest tests), Swift iOS native module + `AppIntents` + `WidgetKit` + `ShareExtension` + Apple `Vision` total-only scanner (`apps/mobile/modules/juvaru-capture/ios/`), `local_capture_inbox` in `localDb.ts`, `CaptureHealthScreen.tsx` with `EN`/`FR` `i18n`, `docs/IOS_BUILD_AND_TESTFLIGHT.md`, `.maestro/phase3_ios_capture_health.yaml`, and full Android verification (`prebuild`, Kotlin unit + `app-debug.apk`, `3/3` instrumentation, `9/9` Maestro E2E flows).
- **Next 3 Tasks (after human approval of Phase 3 Gate):**
  1. On a macOS host with Xcode 15+, compile and verify the iOS build & extensions via `docs/IOS_BUILD_AND_TESTFLIGHT.md` (`npx expo prebuild --platform ios --clean`, `pod install`, physical iPhone Wallet Shortcut / Action Button / Lock Screen Widget / Share Sheet tests).
  2. Phase 4 Task 1: Charts & spending insights + CSV/PDF employer reimbursement reports (`@juvaru/core` + UI).
  3. Phase 4 Task 2: Subscription tracker, household/trip modes, digest mode, Wear OS tagging, and Android total-only receipt scan.
- **Exact Commands:**
  - `npm run lint; npm run typecheck; npm run test`
  - `npx supabase start; npm run test:db; npx supabase stop --no-backup`
  - `powershell -NoProfile -ExecutionPolicy Bypass -File ./scripts/e2e.ps1`
- **Human To-Do:** Review `docs/GATE_REPORT.md` and approve Phase 3 Gate; compile & test iOS targets on macOS/iPhone per `docs/IOS_BUILD_AND_TESTFLIGHT.md`.

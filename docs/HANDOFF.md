# Handoff
- **Phase:** Phase 0 complete with Phase C–E updates (CI fixed, Editable Design System built); ready to verify post-migration Maestro E2E and human phone install before Phase 1.
- **Done:**
  - `ee90af3` `chore: snapshot before resume audit` (`pre-resume-snapshot` tag)
  - `5b909e0` `fix(ci): use preinstalled runner Android SDK and add Samsung install notes` (CI run `48109253600` passed, uploaded `juvaru-debug-apk`)
  - `cbe8ac0` Phase D rule merge (`AGENTS.md`, `docs/BLOCKERS.md`), Phase E Design System (`design/tokens.json`, `packages/ui`, `docs/DESIGN.md`, `App.tsx` migration, `.maestro/theme_smoke.yaml`).
  - Current commit: Fixed Design Playground visibility (`__DEV__ || isDebug`) and Android status/nav bar `SafeAreaView` padding in `apps/mobile/App.tsx`, rebuilt `app-debug.apk`, cleared `BLOCKER-1`, and passed `lint` / `typecheck` / `9/9` unit tests / `3/3` Maestro E2E flows (`capture_smoke`, `smoke_settings`, `theme_smoke`).
- **In Progress:** None (waiting for human Samsung phone test approval before Phase 1).
- **Next 3 Tasks:**
  1. Wait for CI `android-debug-apk` on the pushed commit and have the human test the latest `juvaru-debug-apk` artifact on their Samsung phone via `docs/MANUAL_TEST_CHECKLIST.md` and reply `"Approved Phase 0, start Phase 1"`.
  2. Start Phase 1 Task 1: Supabase Auth, encrypted local SQLite (`SQLCipher` / Keystore), outbox sync, append-only ledger + audit log + Postgres RLS tests.
  3. Build Phase 1 screens (Auth, Capture Onboarding, Groups, Add Expense, Friends, Personal Spaces, Settings) using `@juvaru/ui` tokens.
- **Decisions & Why:** Recorded in `docs/DECISIONS.md` (Expo prebuild standalone APK with `debuggableVariants = []`; `CMAKE_OBJECT_PATH_MAX=160` + `C:/jc` for Windows `rnsvg` CMake; `@juvaru/ui` single-source tokens; `__DEV__ || isDebug` + Android `StatusBar.currentHeight` inset in `apps/mobile/App.tsx`).
- **Known Bugs / Blockers:** None currently active (`BLOCKER-1` resolved in `docs/BLOCKERS.md`).
- **Exact Commands:**
  - `npm run design:build`
  - `npm run lint`
  - `npm run typecheck`
  - `npm run test`
  - `npm run test:db`
  - `npx supabase stop` (before running emulator on 8 GB host) then `powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\e2e.ps1`
- **Human To-Do:**
  1. Download the new `juvaru-debug-apk` artifact from GitHub Actions (`darknp611-ctrl/juvaru` → **Actions**) and follow the updated steps in `docs/MANUAL_TEST_CHECKLIST.md` (including Samsung *Auto Blocker* check).
  2. Start a fresh chat and paste the `/resume` prompt below.

# Handoff
- **Phase:** Phase 0 complete with Phase C–E updates (CI fixed, Editable Design System built); ready to verify post-migration Maestro E2E and human phone install before Phase 1.
- **Done:**
  - `ee90af3` `chore: snapshot before resume audit` (`pre-resume-snapshot` tag)
  - `5b909e0` `fix(ci): use preinstalled runner Android SDK and add Samsung install notes` (CI run `48109253600` passed, uploaded `juvaru-debug-apk`)
  - Current commit: Phase D rule merge (`AGENTS.md`, `docs/BLOCKERS.md`), Phase E Design System (`design/tokens.json`, `packages/ui`, `docs/DESIGN.md`, `App.tsx` migration, `.maestro/theme_smoke.yaml`), and passing `lint` / `typecheck` / `9/9` unit tests / `test:db` / local `app-debug.apk` build.
- **In Progress:** None (emulator Maestro re-run after `@juvaru/ui` migration logged in `docs/BLOCKERS.md` due to `0.82 GB` free host RAM while Docker/Supabase were running).
- **Next 3 Tasks:**
  1. Stop local Supabase (`npx supabase stop`), run `.\scripts\e2e.ps1` to verify `capture_smoke.yaml` + `theme_smoke.yaml` + `smoke_settings.yaml` on the updated `app-debug.apk`, and clear `BLOCKER-1` in `docs/BLOCKERS.md`.
  2. Have the human test the latest CI `juvaru-debug-apk` artifact on their Samsung phone via `docs/MANUAL_TEST_CHECKLIST.md` and reply `"Approved Phase 0, start Phase 1"`.
  3. Start Phase 1 Task 1: Supabase Auth, encrypted local SQLite (`SQLCipher` / Keystore), outbox sync, append-only ledger + audit log + Postgres RLS tests.
- **Decisions & Why:** Recorded in `docs/DECISIONS.md` (Expo prebuild standalone APK with `debuggableVariants = []`; `CMAKE_OBJECT_PATH_MAX=160` + `C:/jc` for Windows `rnsvg` CMake; `@juvaru/ui` single-source tokens).
- **Known Bugs / Blockers:** `BLOCKER-1` in `docs/BLOCKERS.md` (`juvaru_test` emulator boot timed out at `0.82 GB` free RAM with Docker/Supabase running concurrently).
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

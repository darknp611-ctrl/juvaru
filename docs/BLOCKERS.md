# Blockers

## BLOCKER-1: `juvaru_test` Emulator Boot Timeout Under Low Free RAM (`0.82 GB`) After Phase E Rebuild
- **Symptom:** `scripts/start-emulator.ps1` timed out after 180s (`emulator-5554` remained `offline`) when re-running `scripts/e2e.ps1` after migrating `apps/mobile/App.tsx` to `@juvaru/ui`.
- **What Was Tried:**
  1. Ran `scripts/e2e.ps1` (attempt 1: timed out waiting for `emulator-5554` in `adb devices`).
  2. Launched `emulator.exe -avd juvaru_test -no-boot-anim -no-window` directly and ran `scripts/e2e.ps1` (attempt 2: `emulator-5554` reached `offline` with only `0.82 GB` free physical RAM on the `7.9 GB` host and did not finish booting within 180s).
- **Suspected Cause:** Docker Desktop + local Supabase containers consume ~3–4 GB of the `7.9 GB` total physical RAM, starving the `2048 MB` Android emulator during cold boot.
- **Workaround / Next Step:** Stop local Supabase containers (`npx supabase stop`) or quit Docker Desktop before running `.\scripts\e2e.ps1` to verify `.maestro/capture_smoke.yaml` and `.maestro/theme_smoke.yaml` against the newly built `app-debug.apk`.

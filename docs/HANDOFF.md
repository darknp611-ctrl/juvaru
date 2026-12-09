# Handoff
- **Branch:** `phase/1-instant-capture-currency` (notification top-2 groups + `"M"` suggestion upgrade installed on `R3CXB03JJ0F`; Phase 2 design preview ready for choice).
- **Implemented:**
  - Notification & popup upgrade: pre-selects ONLY top 2 most-used groups (`CaptureStore.topMostUsedGroups(limit=2)` sorted by ledger + headless usage frequency), `Split/Group` inline `RemoteInput` matching (`findMatchingTargets` updates notification pills & opens live-filtered `CaptureQuickPopupActivity` with search box when 2+ or 0 matches).
  - Verified after final edit: `npm run lint`, `npm run typecheck`, `npm run test` (`11 files / 40 tests`), `:juvaru-capture:testDebugUnitTest` (`7/7`), `:app:assembleDebug`, and APK install + notification verification on `R3CXB03JJ0F` (`Top groups: SNA, Homs (or tap Split/Group to search)`).
  - Phase 2 preparation (no Phase 2 code written yet): `docs/PHASE2_WIREFRAMES.html` created with Palette Option A & Option B (Light + Dark) and all 9 screen wireframes.
- **Exact Commands:**
  - `npm run lint; npm run typecheck; npm run test`
  - `cd apps/mobile/android && .\gradlew.bat :juvaru-capture:testDebugUnitTest :app:assembleDebug --no-daemon`
- **Human To-Do:** Choose **Palette Option A or B** (and confirm wireframes in `docs/PHASE2_WIREFRAMES.html`), and run your real Samsung Wallet + phone restart test when ready to green-light Phase 2 coding.

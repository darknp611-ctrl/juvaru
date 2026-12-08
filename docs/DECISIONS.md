# Decisions

## 2026-12-08 — React Native Setup: Expo Development Build (`expo prebuild`) + Local Expo Kotlin Module
- **Decision:** Use **Expo Development Build** (`expo` + `expo-dev-client` + `expo prebuild --platform android`) with a local Expo/React Native Kotlin module (`apps/mobile/modules/juvaru-capture`), rather than Expo Go or pure bare React Native CLI.
- **Why:**
  1. **Custom Kotlin support:** Expo Go cannot run custom native Kotlin `NotificationListenerService`, `BroadcastReceiver`, or notification quick actions. Expo Development Build with `prebuild` generates standard `android/` Gradle projects where custom Kotlin modules and `AndroidManifest.xml` service declarations work identically to bare React Native.
  2. **Clean separation:** Placing our Android capture service, parser, dedup, and instrumentation tests inside a local native module + Expo config plugin ensures `npx expo prebuild` stays reproducible without overwriting custom Kotlin code.
  3. **Tooling & CI:** Keeps TypeScript, Metro monorepo resolution, SQLite (`expo-sqlite`), and CI `./gradlew assembleDebug` builds straightforward while preserving full native Kotlin and Android Keystore access.

## 2026-12-08 — Monorepo & Test Tooling
- **Decision:** npm workspaces (`apps/mobile`, `packages/core`) with TypeScript, ESLint, and Vitest (+ `fast-check` for property-based money/split tests).
- **Why:** `packages/core` stays pure TypeScript with zero UI/React Native imports (`AGENTS.md`), letting unit and property-based tests run in milliseconds in CI without needing an Android runtime.

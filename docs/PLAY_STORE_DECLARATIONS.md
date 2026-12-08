# Google Play Console Declarations — Juvaru (Phase 2 Public Launch)

This document records the exact declarations required for Google Play Console submission of Juvaru (`com.juvaru.app`).

## 1. App Access & Core Purpose
- **Category:** Finance (Personal & Shared Expense Tracking)
- **Real-Money Movement:** **None.** Juvaru records expenses and settlements for informational tracking only; it does not initiate bank transfers, card charges, or peer-to-peer payments.
- **Pricing:** Free, no ads, no paid tiers or paywalls.

## 2. Permissions Declaration: `BIND_NOTIFICATION_LISTENER_SERVICE`
- **Permission:** `android.permission.BIND_NOTIFICATION_LISTENER_SERVICE` (`JuvaruNotificationListenerService`)
- **Policy Justification:** Core user-facing feature — automatic, opt-in expense detection from wallet and banking payment alerts.
- **User Consent Flow:** `CaptureOnboardingScreen` explains what is read and discarded *before* launching `android.settings.ACTION_NOTIFICATION_LISTENER_SETTINGS`.
- **Data Minimization Guarantees:**
  1. Drops any notification whose package name is not in the user-configured allowlist.
  2. Ignores promotions, OTPs, and declined payment alerts.
  3. Discards raw notification text immediately in memory after structured extraction (never written to SQLite, logs, or network).
  4. Unconfirmed captures stay on-device; shared expenses require explicit user confirmation.
  5. Release builds strip debug/shell test packages (`debuggableVariants = []`, `BuildConfig.DEBUG` gated).

## 3. Data Safety Form Declarations
### Data Collected (Only if User Signs In for Cloud Sync)
| Data Type | Collected | Shared | Purpose | Ephemeral / Notes |
| :--- | :--- | :--- | :--- | :--- |
| **Email address** | Yes (Account sign-in only) | No | App functionality (Auth, claiming placeholder friends) | Optional; app works offline without sign-in |
| **User IDs** | Yes (Account sign-in only) | With group/friend participants | App functionality (Shared ledger sync) | Anonymized to `"Deleted user"` on deletion |
| **Financial info (Purchase history / expense entries)** | Yes (User-confirmed entries) | With explicit group/friend participants | App functionality (Expense splitting & personal tracking) | Unconfirmed captures & raw notification text are **never** collected/uploaded |
| **App interactions / Diagnostics / Ads** | **No** | **No** | N/A | Zero ad or analytics SDKs |

### Security Practices
- **Data encrypted in transit:** Yes (TLS 1.2+ for Supabase Auth/Postgres REST).
- **Data encrypted at rest:** Yes (Android Keystore-backed SQLCipher local DB; AES-256 cloud storage with Postgres RLS).
- **Data deletion request:** Yes — in-app **Settings -> Privacy & Data -> Delete & Anonymize Account** deletes private spaces, budgets, merchant rules, balance links, and consents, and anonymizes shared records.
- **Data export:** Yes — in-app **Settings -> Privacy & Data -> Export All Data (JSON)**.

## 4. Build & Release Integrity Checklist
- Target SDK: Android 14 (API 34+) per Play Console requirements.
- `debuggableVariants = []` in release configuration.
- `com.android.shell` capture test allowlist blocked in release builds (`!BuildConfig.DEBUG` guard in `CaptureStore` / `JuvaruCaptureModule`).
- Remote parser config updates verified with RFC 8032 `Ed25519Verifier.kt` + version rollback protection.
- Service-role keys excluded from mobile app bundle (enforced by automated Vitest check).

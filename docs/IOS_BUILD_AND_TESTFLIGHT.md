# Juvaru iOS Build, Extensions & TestFlight Guide (Phase 3)

Because the main development environment runs on Windows, the iOS Swift native module and extensions live in `apps/mobile/modules/juvaru-capture/ios/` and must be compiled and verified on a **macOS host with Xcode 15+ and iOS 17+ SDK**.

## 1. Included iOS Native Components
- `apps/mobile/modules/juvaru-capture/ios/JuvaruCapture.podspec` — Expo Modules Core CocoaPod linking `Vision`, `CryptoKit`, `Security`, `AppIntents`, and `WidgetKit`.
- `Sources/JuvaruCaptureStore.swift` — App Group (`group.com.juvaru.app`) shared store with 15-minute fingerprint deduplication and `CryptoKit` `Curve25519` Ed25519 signed remote parser config verification (zero raw notification or receipt text persisted).
- `Sources/JuvaruReceiptParser.swift` — On-device total-only receipt parser + Apple `Vision` (`VNRecognizeTextRequest`) wrapper that discards OCR strings immediately after extracting total, currency, merchant, and optional card last 4 digits.
- `Sources/JuvaruCaptureModule.swift` — Expo native bridge exposing `getPendingInbox`, `applyDecision`, `ingestStructuredPayment`, `scanTotalOnlyReceipt`, `generateRandomHexKey` (`SecRandomCopyBytes`), and `applySignedParserConfig`.
- `Sources/JuvaruPaymentIntents.swift` — `RecordJuvaruPaymentIntent` (`AppIntents`, `iOS 17+`) and `JuvaruShortcutsProvider` for Wallet Tap-to-Pay Transaction automations, Siri, and Action Button.
- `Sources/JuvaruLockScreenWidget.swift` — `WidgetKit` Lock Screen `accessoryCircular` and `accessoryRectangular` quick-capture widget linking to `juvaru://capture?source=lockscreen_widget`.
- `Sources/JuvaruShareReceiptViewController.swift` — iOS Share Extension (`NSExtension`) extracting total-only fields from shared receipt images or text into the App Group Pending Inbox.

## 2. Generating & Building on macOS
```bash
npm ci
cd apps/mobile
npx expo prebuild --platform ios --clean
cd ios && pod install && cd ..
npx expo run:ios --configuration Release
```

## 3. Xcode Targets Checklist (App Group + Extensions)
1. Enable **App Groups** (`group.com.juvaru.app`) on the main `Juvaru` app target, the WidgetKit Extension target, and the Share Extension target.
2. Add `JuvaruLockScreenWidget.swift` + `JuvaruCaptureStore.swift` to the **WidgetKit Extension** target (`@main` WidgetBundle).
3. Add `JuvaruShareReceiptViewController.swift`, `JuvaruReceiptParser.swift`, and `JuvaruCaptureStore.swift` to the **Share Extension** target with `NSExtensionActivationSupportsImageWithMaxCount = 1` and `NSExtensionActivationSupportsText = YES`.
4. Verify `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription`, and `juvaru://` URL scheme in `Info.plist` (auto-applied by `apps/mobile/plugins/withJuvaruCapture.js`).

## 4. Physical iPhone Manual Verification (Honest Best-Effort Capture)
1. Install the Xcode / TestFlight build on a physical iPhone (iOS 17+).
2. Open **Apple Shortcuts -> Automation -> + -> Transaction** (Wallet), choose a supported card, select **Run Immediately**, and bind **Record Payment in Juvaru** (`RecordJuvaruPaymentIntent`).
3. Tap to pay with the iPhone locked and Juvaru closed; verify the payment lands in **Pending Inbox** as `UNREVIEWED` without creating any shared debt.
4. Test **Action Button** / **Lock Screen Widget** quick capture and **Share Sheet** receipt image import (verify only total, currency, and merchant are stored).
5. Inspect **Settings -> Capture Health & Receipt Scan** and record real capture rates per bank/card honestly before public App Store submission.

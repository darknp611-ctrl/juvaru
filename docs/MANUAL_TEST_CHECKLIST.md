# Manual Test Checklist (Real Samsung Phone — No USB Cable Needed)

Follow these steps on your physical Samsung phone after Phase 0 CI completes:

## 1. Download & Install the CI-Built Debug APK
1. On your phone's browser (or transfer via Quick Share/Drive), open your private GitHub repo `darknp611-ctrl/juvaru` → **Actions** tab → latest passing **CI** run → **Artifacts** → download **`juvaru-debug-apk`**.
2. Extract the zip on your phone (My Files → tap the zip → Extract) and tap **`app-debug.apk`** to install it.
3. If Android asks *"Allow from this source"* for My Files / Chrome, toggle it **On** and tap **Install**.
4. **If Samsung still blocks installation ("App not installed" / "Blocked for security"):**
   - Open **Settings → Security and privacy → Auto Blocker** and turn **Auto Blocker** **Off** temporarily while testing the debug APK (re-enable after testing if you prefer).
   - If Google Play Protect prompts *"Unsafe app blocked"*, tap **More details → Install anyway** (debug APKs use a local test signing key, not a Play Store release key).
   - If you previously installed an older `Juvaru` build with a different signing key, uninstall **Juvaru** first, then install `app-debug.apk`.

## 2. Allow Restricted Settings & Grant Notification Access
1. Open **Settings → Apps → Juvaru**.
2. Tap the **three-dot menu (`⋮`)** in the top-right corner and tap **Allow restricted settings** (enter your phone PIN/biometrics if asked).
   *(If you don't see the three-dot menu yet, try Step 3 first — Android shows the "Restricted setting" dialog, and after tapping OK the `⋮` option appears in App Info.)*
3. Open **Settings → Security and privacy → More security settings → Notification access** (or search **Notification access** in Settings), find **Juvaru Payment Capture**, and turn it **On**.
4. Open the **Juvaru** app once and confirm **Notification Access: ENABLED** appears at the top (and grant Notifications permission if asked).

## 3. Battery Optimization Check (Samsung One UI)
1. Open **Settings → Apps → Juvaru → Battery**.
2. Select **Unrestricted** (so Samsung's background cleaner does not kill `JuvaruNotificationListenerService` when the screen is locked).

## 4. Real Wallet Payment Test (Phone Locked & App Closed)
1. Swipe **Juvaru** away from the Recents app switcher so the app is completely closed, then **lock your phone screen**.
2. Make a real purchase using **Samsung Wallet** or **Google Wallet** (or an allowlisted bank app) and wait for the wallet payment notification to appear.
3. Unlock your phone and open **Juvaru → Refresh Pending Inbox**.
4. **Check & record:**
   - [ ] Did Juvaru capture the payment while locked and closed?
   - [ ] Did the amount, currency, and merchant match?
   - [ ] Did tapping a quick action (`Personal` / `Share`) update the item?

## 5. Offline Test
1. Turn on **Airplane mode** on your phone.
2. Open **Juvaru** and verify your captured Pending Inbox items still load locally from on-device SQLite and accept `Personal` / `Share` / `Ignore` decisions without internet.
3. Turn **Airplane mode** off when finished.

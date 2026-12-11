# Juvaru Design System

## Principles
- **Tone:** Calm, trustworthy, friendly money app — clean light and dark surfaces, tabular amounts, minimal borders and subtle elevation, 16px rounded corners.
- **Capture-first Home:** Item box sits on top so unconfirmed payment captures are one tap away (`Personal`, `Split`, `Ignore`), followed by a balance summary and a prominent Add Expense action.
- **Accessibility:**
  - Minimum **48dp** touch targets on buttons, chips, inputs, list items, and toggles.
  - **WCAG AA** contrast (`>= 4.5:1` for body text, `>= 3:1` for large text and UI controls) verified in both light and dark modes. Dark ink (`#0A1915`) is used on vibrant fills (Emerald, Malachite, Amber, Pink, Azure, Blaze Orange), and darkened tints (`primary` `#047857`, `positive` `#037D36`, `negative` `#C81E4B`, `secondary` `#0066B8`, `warning` `#8A6200`, `accent` `#C23D00`) are used for body text and icons on light `#FFFFFF` surfaces.
  - Never rely on color alone: always include `"owes you"` / `"you owe"` or explicit `+` / `−` signs with tabular numbers (`tabular-nums`).
  - Respects OS font scaling and reduced-motion preferences (`AccessibilityInfo.isReduceMotionEnabled`).
- **Token-only Styling:** `design/tokens.json` is the single source of truth. Run `npm run design:build` to generate `packages/ui/src/theme/tokens.ts`. Hardcoded hex colors and magic numeric `fontSize` values in `apps/mobile` screens are blocked by automated tests.

## Palette & Color Roles
- **Emerald (`#06D6A0`)**: brand primary fills (main buttons, active tab badge, floating add button, logo badge). Darkened light-mode text/icon tint: `#047857`.
- **Malachite (`#04E762`)**: positive balances / `"owes you"` / settled / success states. Darkened light-mode text tint: `#037D36`.
- **Bubblegum Pink (`#EF476F`)**: `"you owe"` / errors / destructive actions. Darkened light-mode text tint: `#C81E4B`; dark-mode text tint: `#FF7596`.
- **Brilliant Azure (`#008BF8`)**: links, info banners, secondary buttons, selected filter chips. Darkened light-mode text tint: `#0066B8`; dark-mode text tint: `#4DAFFF`.
- **Amber Flame (`#F5B700`)**: pending / needs attention / warnings (Item box badges, `"needs details"`). Darkened light-mode text tint: `#8A6200`.
- **Blaze Orange (`#FB5607`)**: sparing highlight accent (new capture badges, celebratory highlights). Darkened light-mode text tint: `#C23D00`; dark-mode text tint: `#FF8447`.

## Screen List (Page-by-Page Redesign Order)
1. **Group 1 — Onboarding Guide, Welcome & Auth**: First-launch 4-slide guide (auto-capture, 1-tap split, connected loop, private by design), Welcome (`Create account`, `Sign in`, `Continue without an account`), Create account (name, email, password show/hide & rules, consent checkbox with privacy/terms modal), Sign in, Forgot password, optional post-sign-in automatic capture prompt.
2. **Group 2 — Home**: Balance hero card, Item box swipe/quick actions, Add Expense button, recent shared activity.
3. **Group 3 — Add Expense / Split Flow & Item Box Detail**: Amount-first entry, payer(s), split mode, receipt photo, Item box detail.
4. **Group 4 — Groups**: Group list with avatar stacks and balance chips, friend-picker member creation, group detail.
5. **Group 5 — Friends**: Friend list, add friend or placeholder (ID/QR entry points), friend detail history.
6. **Group 6 — Personal**: Month switcher, budget progress, entries first, add-expense bottom sheet, category bars, insights link.
7. **Group 7 — Settings & Account**: Profile photo, language, theme, capture settings, privacy/data, debug-only Developer section (`Design Playground`, replay guide, sample data toggle).
8. **Group 8 — My ID / QR / Share**: Visual profile sharing card and QR display.

## How to Change the Design
1. Edit **`design/tokens.json`** (colors for `light`/`dark`, typography scale, `8 px` spacing grid, radius, elevation).
2. Run **`npm run design:build`** to regenerate `packages/ui/src/theme/tokens.ts`.
3. Open **Design Playground** in a debug build (`__DEV__ || isDebugBuild`) to inspect every token and reusable component in Light and Dark modes.
4. Run `npm run lint`, `npm run typecheck`, and `npm run test` before committing.

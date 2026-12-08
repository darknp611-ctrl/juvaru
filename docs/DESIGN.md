# Juvaru Design System

## Principles
- **Tone:** Calm, trustworthy, friendly money app — clear hierarchy, minimal shadows, high contrast, zero visual clutter.
- **Capture-first Home:** Pending Inbox sits on top so unconfirmed payment captures are one tap away, followed by balance summary and a quick-add action.
- **Amount-first Expense Entry:** Enter the total amount and currency before participants/splits; always use tabular numbers (`tabular-nums`) and explicit `+` / `−` signs with text labels (never color alone).
- **Accessibility:**
  - Minimum **48dp** touch targets on all buttons, chips, inputs, list items, and toggles.
  - **WCAG AA** contrast in both light and dark modes.
  - Respects OS font scaling and reduced-motion preferences (`AccessibilityInfo.isReduceMotionEnabled`).
- **Token-only Styling:** Screens and components must import tokens from `@juvaru/ui` (`design/tokens.json` → `packages/ui/src/theme/tokens.ts`). Hardcoded hex colors and magic font sizes in `apps/mobile` screens are blocked by lint/tests.

## Screen List
1. **Auth** — Email/password or magic-link sign-in and account creation.
2. **Home (Capture-first)** — Pending Inbox on top, net balance summary, quick-add expense button.
3. **Groups (List & Detail)** — Shared group balances, simplified debts, activity feed, member management.
4. **Add Expense** — Amount-first entry, payer(s), split mode (equal, exact, percent, shares, adjustment, manual itemized).
5. **Friends** — 1:1 balances, friend ledger, placeholder member claiming.
6. **Personal Spaces** — Private categories, monthly totals, month-end carry-forward and reimbursements.
7. **Expense Detail (History)** — Append-only revision history, comments, dispute flag.
8. **Settle Up** — Record-only partial or full settlements between friends/groups.
9. **Settings** — Theme mode (`light` / `dark` / `system`), capture allowlist, notification access status, privacy export/delete account.
10. **Capture Onboarding** — Plain-language explanation of what Juvaru reads and discards *before* opening Android Notification Access settings.
11. **Design Playground (Dev-only)** — Hidden in release builds (`__DEV__ || isDebug`); previews all colors, typography, and UI kit components in light and dark modes.

## How to Change the Design
1. Edit **`design/tokens.json`** (colors for `light`/`dark`, `typography.sizes`, `spacing`, `radius`, `elevation`).
2. Run **`npm run design:build`** to regenerate `packages/ui/src/theme/tokens.ts`.
3. Open the app in development mode and tap **Design Playground** to inspect every token and component in both Light and Dark modes.
4. Run `npm run lint`, `npm run typecheck`, and `npm run test` before committing.

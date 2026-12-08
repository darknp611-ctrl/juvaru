// AUTO-GENERATED from design/tokens.json via `npm run design:build`.
// Do not edit manually; edit design/tokens.json and re-run `npm run design:build`.

export const tokens = {
  "$schema": "https://juvaru.app/schemas/tokens.v1.json",
  "colors": {
    "light": {
      "background": "#F8FAFC",
      "surface": "#FFFFFF",
      "text": "#0F172A",
      "textMuted": "#475569",
      "border": "#E2E8F0",
      "primary": "#0F766E",
      "onPrimary": "#FFFFFF",
      "primarySoft": "#CCFBF1",
      "positive": "#15803D",
      "negative": "#C2410C",
      "warning": "#B45309"
    },
    "dark": {
      "background": "#0B1220",
      "surface": "#111827",
      "text": "#F1F5F9",
      "textMuted": "#94A3B8",
      "border": "#1F2937",
      "primary": "#2DD4BF",
      "onPrimary": "#042F2E",
      "primarySoft": "#134E4A",
      "positive": "#4ADE80",
      "negative": "#FB923C",
      "warning": "#FBBF24"
    }
  },
  "typography": {
    "fontFamily": "System",
    "sizes": {
      "display": 32,
      "title": 22,
      "body": 16,
      "caption": 13
    },
    "weights": {
      "regular": "400",
      "medium": "500",
      "semibold": "600",
      "bold": "700"
    },
    "tabularNums": true
  },
  "spacing": {
    "xs": 4,
    "sm": 8,
    "md": 12,
    "lg": 16,
    "xl": 24,
    "xxl": 32
  },
  "radius": {
    "sm": 8,
    "md": 12,
    "lg": 20
  },
  "elevation": {
    "none": {
      "shadowOpacity": 0,
      "shadowRadius": 0,
      "shadowOffsetY": 0,
      "elevation": 0
    },
    "sm": {
      "shadowOpacity": 0.06,
      "shadowRadius": 4,
      "shadowOffsetY": 1,
      "elevation": 1
    },
    "md": {
      "shadowOpacity": 0.1,
      "shadowRadius": 8,
      "shadowOffsetY": 2,
      "elevation": 2
    }
  }
} as const;

export type ThemeMode = 'light' | 'dark' | 'system';
export type ColorScheme = 'light' | 'dark';
export type ThemeColors = (typeof tokens.colors)['light'] | (typeof tokens.colors)['dark'];
export type DesignTokens = typeof tokens;

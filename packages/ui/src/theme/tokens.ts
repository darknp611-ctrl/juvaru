// AUTO-GENERATED from design/tokens.json via `npm run design:build`.
// Do not edit manually; edit design/tokens.json and re-run `npm run design:build`.

export const tokens = {
  "colors": {
    "light": {
      "background": "#F7F9FB",
      "surface": "#FFFFFF",
      "surfaceMuted": "#EFF3F7",
      "text": "#0F172A",
      "textMuted": "#475569",
      "border": "#D8E1EB",
      "primary": "#047857",
      "primaryFill": "#06D6A0",
      "onPrimary": "#0A1915",
      "primarySoft": "#E6FCF5",
      "secondary": "#0066B8",
      "secondaryFill": "#008BF8",
      "secondarySoft": "#E6F3FF",
      "positive": "#037D36",
      "positiveFill": "#04E762",
      "positiveSoft": "#E3FCEB",
      "negative": "#C81E4B",
      "negativeFill": "#EF476F",
      "negativeSoft": "#FFE8EE",
      "warning": "#8A6200",
      "warningFill": "#F5B700",
      "warningSoft": "#FFF6D6",
      "accent": "#C23D00",
      "accentFill": "#FB5607",
      "accentSoft": "#FFF0E8",
      "disabledBg": "#E2E8F0",
      "disabledText": "#526071"
    },
    "dark": {
      "background": "#0B1117",
      "surface": "#111820",
      "surfaceMuted": "#19222C",
      "text": "#F3F6FA",
      "textMuted": "#9CA8B8",
      "border": "#263240",
      "primary": "#06D6A0",
      "primaryFill": "#06D6A0",
      "onPrimary": "#0A1915",
      "primarySoft": "#083327",
      "secondary": "#4DAFFF",
      "secondaryFill": "#008BF8",
      "secondarySoft": "#062847",
      "positive": "#04E762",
      "positiveFill": "#04E762",
      "positiveSoft": "#053318",
      "negative": "#FF7596",
      "negativeFill": "#EF476F",
      "negativeSoft": "#3A101B",
      "warning": "#F5B700",
      "warningFill": "#F5B700",
      "warningSoft": "#332600",
      "accent": "#FF8447",
      "accentFill": "#FB5607",
      "accentSoft": "#381404",
      "disabledBg": "#1F2937",
      "disabledText": "#8A96A8"
    }
  },
  "typography": {
    "fontFamily": "System",
    "sizes": {
      "display": 32,
      "title": 22,
      "subtitle": 18,
      "body": 16,
      "caption": 13
    },
    "weights": {
      "regular": "400",
      "medium": "500",
      "semibold": "600",
      "bold": "700"
    }
  },
  "spacing": {
    "xs": 4,
    "sm": 8,
    "md": 16,
    "lg": 24,
    "xl": 32,
    "xxl": 48
  },
  "radius": {
    "sm": 8,
    "md": 16,
    "lg": 24,
    "pill": 999
  },
  "elevation": {
    "none": {
      "shadowOpacity": 0,
      "shadowRadius": 0,
      "shadowOffsetY": 0,
      "elevation": 0
    },
    "sm": {
      "shadowOpacity": 0.05,
      "shadowRadius": 6,
      "shadowOffsetY": 2,
      "elevation": 1
    },
    "md": {
      "shadowOpacity": 0.08,
      "shadowRadius": 12,
      "shadowOffsetY": 4,
      "elevation": 3
    }
  }
} as const;

export type ThemeMode = 'light' | 'dark' | 'system';
export type ColorScheme = 'light' | 'dark';
export type ThemeColors = (typeof tokens.colors)['light'] | (typeof tokens.colors)['dark'];
export type DesignTokens = typeof tokens;

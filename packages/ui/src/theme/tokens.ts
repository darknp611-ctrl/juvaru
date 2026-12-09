// AUTO-GENERATED from design/tokens.json via `npm run design:build`.
// Do not edit manually; edit design/tokens.json and re-run `npm run design:build`.

export const tokens = {
  "$schema": "https://juvaru.app/schemas/tokens.v1.json",
  "colors": {
    "light": {
      "background": "#F7F9F8",
      "surface": "#FFFFFF",
      "surfaceSubtle": "#EEF2F0",
      "text": "#13201E",
      "textMuted": "#465855",
      "border": "#C6D2CF",
      "primary": "#2A4D48",
      "onPrimary": "#FFFFFF",
      "primarySoft": "#DCECE9",
      "primarySoftText": "#1E3A36",
      "naples": "#F3D58D",
      "onNaples": "#1C2625",
      "naplesSoft": "#FEF6DC",
      "eugenia": "#BA2D30",
      "onEugenia": "#FFFFFF",
      "eugeniaSoft": "#FDE8E8",
      "ochre": "#9A5B13",
      "ochreSolid": "#C88326",
      "ochreSoft": "#FBEFD9",
      "onOchreSoft": "#6B3E09",
      "positive": "#1F7A4C",
      "positiveSoft": "#DCF4E6",
      "negative": "#BA2D30",
      "warning": "#9A5B13",
      "disabledBg": "#E2E8E6",
      "disabledText": "#5D6E6B",
      "avatarBg1": "#2A4D48",
      "avatarFg1": "#FFFFFF",
      "avatarBg2": "#F3D58D",
      "avatarFg2": "#1C2625",
      "avatarBg3": "#BA2D30",
      "avatarFg3": "#FFFFFF",
      "avatarBg4": "#C88326",
      "avatarFg4": "#FFFFFF"
    },
    "dark": {
      "background": "#0C1312",
      "surface": "#131E1C",
      "surfaceSubtle": "#1D2B29",
      "text": "#F2F7F6",
      "textMuted": "#9EB0AC",
      "border": "#314441",
      "primary": "#5EA39A",
      "onPrimary": "#081C19",
      "primarySoft": "#1A3531",
      "primarySoftText": "#A8DCD4",
      "naples": "#F3D58D",
      "onNaples": "#1C2625",
      "naplesSoft": "#362D12",
      "eugenia": "#F27275",
      "onEugenia": "#29090A",
      "eugeniaSoft": "#3E1416",
      "ochre": "#EBB354",
      "ochreSolid": "#D99B38",
      "ochreSoft": "#3B280D",
      "onOchreSoft": "#FCE2AE",
      "positive": "#5CD68D",
      "positiveSoft": "#0E321F",
      "negative": "#F27275",
      "warning": "#EBB354",
      "disabledBg": "#1F2D2B",
      "disabledText": "#728581",
      "avatarBg1": "#5EA39A",
      "avatarFg1": "#081C19",
      "avatarBg2": "#F3D58D",
      "avatarFg2": "#1C2625",
      "avatarBg3": "#F27275",
      "avatarFg3": "#29090A",
      "avatarBg4": "#EBB354",
      "avatarFg4": "#241704"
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

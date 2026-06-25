// Design tokens. Two palettes (dark charcoal + light) sharing the lime-yellow accent.

export const darkColors = {
  bg: "#2B2E33",
  bgDeep: "#232529",
  card: "#3A3E45",
  cardElevated: "#42474F",
  cardWhite: "#FFFFFF",
  track: "#4A4F58",
  trackDark: "#2F3338",

  accent: "#E9FB57",
  accentDim: "#C7D84A",
  accentText: "#1E2024",

  textPrimary: "#F3F5F7",
  textSecondary: "#9AA1AB",
  textOnWhite: "#1E2024",
  textOnWhiteMuted: "#6B7280",

  pill: "#33373D",
  pillBorder: "#474C54",
  line: "#454A52",

  success: "#9BE36B",
  danger: "#FF6B6B",
  info: "#6FA8FF",
};

export const lightColors: typeof darkColors = {
  bg: "#EEF1F6",
  bgDeep: "#FFFFFF",
  card: "#FFFFFF",
  cardElevated: "#F4F6FA",
  cardWhite: "#FFFFFF",
  track: "#E1E5EC",
  trackDark: "#E8EBF1",

  accent: "#E0F23F",
  accentDim: "#C7D84A",
  accentText: "#1E2024",

  textPrimary: "#171A1F",
  textSecondary: "#6B7480",
  textOnWhite: "#1E2024",
  textOnWhiteMuted: "#6B7280",

  pill: "#EDEFF4",
  pillBorder: "#DCE0E8",
  line: "#E6E9EF",

  success: "#3FAE5A",
  danger: "#E5484D",
  info: "#3B82F6",
};

export type Palette = typeof darkColors;

// Default/fallback palette (used by any code that imports `colors` directly).
export const colors = darkColors;

export const radius = {
  sm: 14,
  md: 18,
  lg: 24,
  xl: 30,
  pill: 999,
} as const;

export const space = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
} as const;

export const font = {
  regular: "400" as const,
  medium: "500" as const,
  semibold: "600" as const,
  bold: "700" as const,
  heavy: "800" as const,
};

export const shadow = {
  card: {
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
};

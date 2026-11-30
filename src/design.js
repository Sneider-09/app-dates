import { Platform } from "react-native";

export const colors = {
  canvas: "#fbf7f1",
  surface: "#fffdf9",
  text: "#2b1734",
  textMuted: "#6b5874",
  brand: "#4c007d",
  brandSubtle: "#efe2f5",
  onBrandMuted: "#f5e7fc",
  divider: "#e7d8e8",
  controlBorder: "#96859d",
  accent: "#f6c65d",
  accentSubtle: "#fce9bc",
  accentText: "#69430a",
  danger: "#9e2841",
  dangerSubtle: "#fae6e8",
  success: "#176450",
  info: "#315685",
  scrim: "#20102a92",
};

export const displayFont = Platform.select({ ios: "Georgia", android: "serif", web: "Georgia, serif" });
export const fontSize = { eyebrow: 11, caption: 12, label: 14, body: 15, input: 16, item: 17 };
export const weight = { medium: "500", semibold: "600", bold: "700", heavy: "800", black: "900" };
export const lineHeight = { compact: 20, body: 22 };
export const type = {
  body: { fontSize: fontSize.body, lineHeight: lineHeight.body },
  section: { fontSize: 20, fontWeight: weight.heavy },
  pageTitle: { fontFamily: displayFont, fontWeight: weight.bold, fontSize: 42, lineHeight: 47, letterSpacing: -0.9 },
  heroTitle: { fontFamily: displayFont, fontWeight: weight.bold, fontSize: 32, lineHeight: 37 },
  dialogTitle: { fontSize: 24, fontWeight: weight.black },
};

export const space = { 4: 4, 6: 6, 8: 8, 9: 9, 10: 10, 12: 12, 13: 13, 15: 15, 16: 16, 20: 20, 24: 24, 32: 32 };
export const radius = { control: 12, button: 13, tile: 15, avatar: 16, card: 20, dialog: 24 };
export const border = { thin: 1 };
export const size = {
  touch: Platform.OS === "ios" ? 44 : 48,
  buttonHeight: 48,
  fieldHeight: 49,
  iconSurface: 44,
  avatar: 52,
  contentWidth: 780,
};

export const elevation = {
  floating: { elevation: 6, shadowColor: colors.text, shadowOpacity: 0.18, shadowRadius: 12, shadowOffset: { width: 0, height: 5 } },
};

export const cardSurface = {
  backgroundColor: colors.surface,
  borderColor: colors.divider,
  borderWidth: border.thin,
  borderRadius: radius.card,
};
export const filledSelection = { backgroundColor: colors.brand };

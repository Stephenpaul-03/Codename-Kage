import { StyleSheet } from "react-native";
import { useTheme } from "react-native-paper";
import { useAppTheme } from "@/hooks/use-app-theme";
import { fontFamilies } from "@/theme/typography";

const palettes = {
  dark: {
    background: "#141516", panel: "#1F2123", recessed: "#191B1D", line: "#3E4144",
    text: "#F7F3E9", muted: "#B7B4AD", accent: "#FFBB57", onAccent: "#21170B",
  },
  light: {
    background: "#F4F0E8", panel: "#FEFBF5", recessed: "#E9E3D8", line: "#CBC3B5",
    text: "#222326", muted: "#56534E", accent: "#8B4D08", onAccent: "#FFFFFF",
  },
};

export function useGaragePalette() {
  const theme = useTheme();
  const { themeId, trueBlack } = useAppTheme();
  const base = theme.dark ? palettes.dark : palettes.light;
  const surfaces = theme.dark && trueBlack ? { ...base, background: "#000000", panel: "#101112", recessed: "#08090A" } : base;
  return themeId === "mono" ? surfaces : { ...surfaces, accent: theme.colors.primary, onAccent: theme.colors.onPrimary };
}

export const garageType = StyleSheet.create({
  heading: { fontFamily: fontFamilies.display, fontSize: 56, letterSpacing: 1.2, lineHeight: 60 },
  title: { fontFamily: fontFamilies.sansBold, fontSize: 21, lineHeight: 27 },
  body: { fontFamily: fontFamilies.sansRegular, fontSize: 15, lineHeight: 21 },
  label: { fontFamily: fontFamilies.sansSemibold, fontSize: 13, lineHeight: 18 },
  reading: { fontFamily: fontFamilies.display, fontSize: 28, lineHeight: 31, fontVariant: ["tabular-nums"] },
});

export function formatOdometer(km: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(km);
}

const costFormat = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 });

export function formatLogCost(amount: number) {
  return costFormat.format(amount);
}

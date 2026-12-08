import React from "react";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { garageType, useGaragePalette } from "@/src/garage/appearance";

export function AppBar({ title, onBack, actions }: {
  title: string;
  onBack?: () => void;
  actions?: React.ReactNode;
}) {
  const colors = useGaragePalette();
  const { left, right } = useSafeAreaInsets();
  return <View style={[styles.divider, { borderColor: colors.line }]}>
    <View style={[styles.row, { paddingLeft: left + 16, paddingRight: right + 16 }]}>
      {onBack ? <AppBarAction icon="arrow-left" label="Go back" onPress={onBack} /> : null}
      <Text accessibilityRole="header" numberOfLines={1}
        style={[garageType.heading, styles.title, { color: colors.text }]}>{title}</Text>
      {actions}
    </View>
  </View>;
}

export function AppBarAction({ icon, label, text, onPress, filled = false, disabled = false }: {
  icon: React.ComponentProps<typeof Icon>["name"];
  label: string;
  text?: string;
  onPress: () => void;
  filled?: boolean;
  disabled?: boolean;
}) {
  const colors = useGaragePalette();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled}
    accessibilityState={{ disabled }} onPress={onPress}
    style={({ pressed }) => [
      styles.action, { borderColor: filled ? colors.accent : colors.line, backgroundColor: filled ? colors.accent : "transparent" },
      text && styles.textAction, (pressed || disabled) && styles.dim,
    ]}>
    <Icon name={icon} size={22} color={filled ? colors.onAccent : colors.text} />
    {text ? <Text style={[garageType.label, { color: filled ? colors.onAccent : colors.text }]}>{text}</Text> : null}
  </Pressable>;
}

const styles = StyleSheet.create({
  divider: { borderBottomWidth: 1 },
  row: { width: "100%", maxWidth: 1180, alignSelf: "center", minHeight: 72, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flex: 1, minWidth: 0, fontSize: 43, lineHeight: 50 },
  action: { width: 46, height: 46, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: 8 },
  textAction: { width: "auto", paddingHorizontal: 10, flexDirection: "row", gap: 4 },
  dim: { opacity: 0.65 },
});

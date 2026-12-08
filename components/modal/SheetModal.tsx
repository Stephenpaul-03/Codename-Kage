import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { IconButton, useTheme } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { DesignText as Text } from "@/components/DesignText";
import { AnimatedPaperModal } from "./modal";
import { SettingsSheetHandle } from "./SheetHandle";

export function SheetModal({
  visible, onDismiss, onHidden, title, children, dismissable = true, zIndex, keyboardAware, fullScreen = false,
}: {
  visible: boolean;
  onDismiss: () => void;
  onHidden?: () => void;
  title: string;
  children?: React.ReactNode;
  dismissable?: boolean;
  zIndex?: number;
  keyboardAware?: boolean;
  fullScreen?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return <AnimatedPaperModal visible={visible} onDismiss={onDismiss} onHidden={onHidden} presentation="sheet"
    keyboardAware={keyboardAware} dismissable={dismissable} fullScreen={fullScreen} sheetOnTablet zIndex={zIndex}
    contentContainerStyle={[styles.panel, { backgroundColor: colors.background }, fullScreen && {
      paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right,
      borderTopLeftRadius: 0, borderTopRightRadius: 0,
    }]}>
    <SettingsSheetHandle showOnTablet />
    <View style={styles.header}>
      <Text variant="headlineSmall" accessibilityRole="header" style={styles.title}>{title}</Text>
      <IconButton icon="close" size={21} accessibilityLabel={`Close ${title}`} disabled={!dismissable} onPress={onDismiss} style={styles.close} />
    </View>
    {children ? <ScrollView style={[styles.scroll, fullScreen && styles.fullScroll]}
      contentContainerStyle={[styles.content, fullScreen && styles.fullContent]}
      keyboardShouldPersistTaps="handled" nestedScrollEnabled>
      {children}
    </ScrollView> : null}
  </AnimatedPaperModal>;
}

const styles = StyleSheet.create({
  panel: { overflow: "hidden" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10, gap: 12 },
  title: { flex: 1, fontSize: 24, lineHeight: 32, fontWeight: "800", letterSpacing: -0.6 },
  close: { margin: 0 },
  scroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  fullScroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 20, gap: 16 },
  fullContent: { width: "100%", maxWidth: 720, alignSelf: "center" },
});

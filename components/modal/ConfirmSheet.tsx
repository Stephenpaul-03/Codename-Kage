import React from "react";
import { Button, Text, useTheme } from "react-native-paper";
import { SheetModal } from "./SheetModal";

export function ConfirmSheet({ visible, title, message, confirmLabel, busy = false, onDismiss, onConfirm }: {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  busy?: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
}) {
  const { colors } = useTheme();
  return <SheetModal visible={visible} title={title} dismissable={!busy} onDismiss={onDismiss} zIndex={2200}>
    <Text variant="bodyMedium">{message}</Text>
    <Button mode="contained" buttonColor={colors.error} textColor={colors.onError} disabled={busy} loading={busy}
      onPress={onConfirm}>{confirmLabel}</Button>
    <Button mode="outlined" disabled={busy} onPress={onDismiss}>Cancel</Button>
  </SheetModal>;
}

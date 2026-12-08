import React from "react";
import { StyleSheet, View } from "react-native";
import { Button, TextInput } from "react-native-paper";
import { SheetModal } from "./modal/SheetModal";

/** Presentation only. The caller owns the form state and save behavior. */
export function EntityEditLayout({
  visible, title, name, onNameChange, onSave, onDismiss, onHidden, canSave, busy = false, children, extraAction,
}: {
  visible: boolean;
  title: string;
  name: string;
  onNameChange: (name: string) => void;
  onSave: () => void;
  onDismiss: () => void;
  onHidden?: () => void;
  canSave: boolean;
  busy?: boolean;
  children?: React.ReactNode;
  extraAction?: React.ReactNode;
}) {
  return <SheetModal visible={visible} title={title} onDismiss={onDismiss} onHidden={onHidden}
    dismissable={!busy} keyboardAware>
    <TextInput label="Name" mode="outlined" value={name} onChangeText={onNameChange} autoCapitalize="sentences"
      maxLength={40} editable={!busy} />
    {children}
    <View style={styles.actions}>
      {extraAction}
      <Button onPress={onDismiss} disabled={busy}>Cancel</Button>
      <Button mode="contained" disabled={!canSave || busy} loading={busy} onPress={onSave}>Save</Button>
    </View>
  </SheetModal>;
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", gap: 10 },
});

import React from "react";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Switch, TextInput } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AnimatedPaperModal } from "@/components/modal/modal";
import type { RootParamList } from "@/navigation/types";
import { garageType, useGaragePalette } from "./appearance";
import { useGarage } from "./GarageProvider";
import { defaultLogTypes, logIcons, type LogType } from "./model";
import { defaultCurrencySymbol, formatLogCost, isCurrencySymbol } from "./preferences";

const icons = Object.keys(logIcons) as (keyof typeof logIcons)[];
const swatches = defaultLogTypes.map(type => ({ color: type.color, label: type.name }));

export function LogPreferencesScreen({ navigation }: NativeStackScreenProps<RootParamList, "LogPreferences">) {
  const colors = useGaragePalette();
  const { data, setCurrencySymbol } = useGarage();
  const [symbol, setSymbol] = React.useState(data?.currencySymbol ?? defaultCurrencySymbol);
  const [saving, setSaving] = React.useState(false);
  const [currencyMessage, setCurrencyMessage] = React.useState("");
  const [editing, setEditing] = React.useState<{ category?: LogType; open: boolean }>();
  const valid = isCurrencySymbol(symbol);

  async function saveCurrency() {
    if (!valid || saving) return;
    setSaving(true);
    setCurrencyMessage("");
    try {
      await setCurrencySymbol(symbol);
      setSymbol(symbol.trim());
      Keyboard.dismiss();
      setCurrencyMessage("Currency updated.");
    } catch {
      setCurrencyMessage("Couldn’t save the currency preference.");
    } finally {
      setSaving(false);
    }
  }

  return <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
    <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      <Pressable accessibilityRole="button" onPress={() => navigation.goBack()} style={styles.back}>
        <Icon name="arrow-left" size={22} color={colors.text} />
        <Text style={[garageType.label, { color: colors.text }]}>Settings</Text>
      </Pressable>
      <Text accessibilityRole="header" style={[garageType.title, { color: colors.text }]}>Logs and currency</Text>
      <View style={[styles.panel, { borderColor: colors.line, backgroundColor: colors.panel }]}>
        <TextInput label="Currency symbol or code" mode="outlined" value={symbol}
          onChangeText={value => { setSymbol(value); setCurrencyMessage(""); }} editable={!saving}
          autoCorrect={false} maxLength={12} outlineColor={colors.line}
          theme={{ colors: { primary: colors.accent, background: colors.panel, onSurface: colors.text } }} />
        <Text style={[garageType.body, { color: colors.muted }]}>
          {valid ? `Example: ${formatLogCost(1250.5, symbol.trim())}. Saved amounts keep their numeric values.` : "Enter up to eight characters."}
        </Text>
        <Button mode="contained" buttonColor={colors.accent} textColor={colors.onAccent}
          disabled={!valid || saving || symbol.trim() === data?.currencySymbol} loading={saving} onPress={saveCurrency}>Save currency</Button>
        {currencyMessage ? <Text accessibilityRole="alert" style={[garageType.body, { color: colors.text }]}>{currencyMessage}</Text> : null}
      </View>
      <Text accessibilityRole="header" style={[garageType.title, { color: colors.text }]}>Log types</Text>
      {data?.logTypes.map(category => <Pressable key={category.id} accessibilityRole="button"
        onPress={() => setEditing({ category, open: true })} style={[styles.row, { borderColor: colors.line, backgroundColor: colors.panel }]}>
        <View style={[styles.dot, { backgroundColor: category.color }]} />
        <Icon name={logIcons[category.icon]} size={21} color={colors.text} />
        <View style={styles.grow}>
          <Text style={[garageType.label, { color: colors.text }]}>{category.name}</Text>
          {category.fuel ? <Text style={[garageType.body, { color: colors.muted }]}>Fuel fields</Text> : null}
        </View>
        <Icon name="chevron-right" size={21} color={colors.muted} />
      </Pressable>)}
      <Button mode="outlined" textColor={colors.accent} icon="plus" onPress={() => setEditing({ open: true })}>Add log type</Button>
    </ScrollView>
    {editing ? <LogTypeEditor category={editing.category} visible={editing.open}
      onDismiss={() => setEditing(current => current && { ...current, open: false })}
      onHidden={() => setEditing(undefined)} /> : null}
  </SafeAreaView>;
}

function LogTypeEditor({ category, visible, onDismiss, onHidden }: {
  category?: LogType;
  visible: boolean;
  onDismiss: () => void;
  onHidden: () => void;
}) {
  const colors = useGaragePalette();
  const { data, saveLogType, retireLogType } = useGarage();
  const [name, setName] = React.useState(category?.name ?? "");
  const [icon, setIcon] = React.useState(category?.icon ?? "other");
  const [color, setColor] = React.useState(category?.color ?? swatches[0].color);
  const [fuel, setFuel] = React.useState(category?.fuel ?? false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const pending = React.useRef(false);

  async function persist(operation: () => Promise<void>, failure: string) {
    if (pending.current) return;
    pending.current = true;
    setError("");
    setBusy(true);
    try {
      await operation();
      Keyboard.dismiss();
      onDismiss();
    } catch {
      setError(failure);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <AnimatedPaperModal visible={visible} onDismiss={onDismiss} onHidden={onHidden} keyboardAware
    dismissable={!busy} presentation="sheet" contentContainerStyle={[styles.sheet, { backgroundColor: colors.panel }]}>
    <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={[garageType.title, { color: colors.text }]}>{category ? "Edit log type" : "Add log type"}</Text>
      <TextInput label="Name" mode="outlined" maxLength={40} value={name} onChangeText={setName}
        editable={!busy} outlineColor={colors.line}
        theme={{ colors: { primary: colors.accent, background: colors.panel, onSurface: colors.text } }} />
      <Text style={[garageType.label, { color: colors.text }]}>Icon</Text>
      <View style={styles.actions}>
        {icons.map(item => <Pressable key={item} accessibilityRole="button" accessibilityLabel={`${item} icon`}
          accessibilityState={{ selected: item === icon }} disabled={busy} onPress={() => setIcon(item)}
          style={[styles.option, { borderColor: item === icon ? colors.accent : colors.line }]}>
          <Icon name={logIcons[item]} size={22} color={colors.text} />
        </Pressable>)}
      </View>
      <Text style={[garageType.label, { color: colors.text }]}>Colour</Text>
      <View style={styles.actions}>
        {swatches.map(swatch => <Pressable key={swatch.color} accessibilityRole="button" accessibilityLabel={`${swatch.label} colour`}
          accessibilityState={{ selected: swatch.color === color }} disabled={busy} onPress={() => setColor(swatch.color)}
          style={[styles.option, { borderColor: swatch.color === color ? colors.accent : colors.line }]}>
          <View style={[styles.dot, { backgroundColor: swatch.color }]} />
        </Pressable>)}
      </View>
      <TextInput label="Custom colour (hex)" mode="outlined" maxLength={7} value={color} onChangeText={setColor}
        editable={!busy} autoCorrect={false} autoCapitalize="characters" outlineColor={colors.line}
        theme={{ colors: { primary: colors.accent, background: colors.panel, onSurface: colors.text } }} />
      <View style={[styles.row, { borderColor: colors.line }]}>
        <View style={styles.grow}>
          <Text style={[garageType.label, { color: colors.text }]}>Fuel fields</Text>
          <Text style={[garageType.body, { color: colors.muted }]}>Ask for litres and full-tank status on new entries.</Text>
        </View>
        <Switch accessibilityLabel="Fuel fields" value={fuel} disabled={busy} color={colors.accent} onValueChange={setFuel} />
      </View>
      {error ? <Text accessibilityRole="alert" style={[garageType.body, { color: colors.text }]}>{error}</Text> : null}
      <View style={styles.actions}>
        {category && (data?.logTypes.length ?? 0) > 1 ? <Button textColor={colors.muted} disabled={busy} onPress={() => {
          Alert.alert("Retire log type?", `Existing ${category.name} entries will appear under Other.`, [
            { text: "Cancel", style: "cancel" },
            { text: "Retire", style: "destructive", onPress: () => persist(() => retireLogType(category.id), "Couldn’t retire this log type.") },
          ]);
        }}>Retire type</Button> : null}
        <Button textColor={colors.muted} disabled={busy} onPress={onDismiss}>Cancel</Button>
        <Button mode="contained" buttonColor={colors.accent} textColor={colors.onAccent}
          disabled={busy || !name.trim() || !/^#[0-9a-f]{6}$/i.test(color)}
          onPress={() => persist(() => saveLogType({ name, icon, color, fuel }, category?.id), "Couldn’t save this log type.")}>Save</Button>
      </View>
    </ScrollView>
  </AnimatedPaperModal>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { width: "100%", maxWidth: 740, alignSelf: "center", padding: 20, gap: 12 },
  back: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6, minHeight: 48 },
  panel: { padding: 12, gap: 10, borderWidth: 1, borderRadius: 8 },
  row: { minHeight: 50, padding: 12, borderWidth: 1, borderRadius: 8, gap: 10, flexDirection: "row", alignItems: "center" },
  dot: { width: 13, height: 13, borderRadius: 7 },
  grow: { flex: 1 },
  sheet: { maxHeight: "92%", borderTopLeftRadius: 14, borderTopRightRadius: 14, overflow: "hidden" },
  sheetScroll: { flexShrink: 1 },
  sheetContent: { padding: 22, gap: 12 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  option: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: 8 },
});

import React from "react";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, Switch, TextInput, useTheme } from "react-native-paper";
import { SafeAreaView } from "react-native-safe-area-context";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { AppBar } from "@/components/layout/AppBar";
import { EntityEditLayout } from "@/components/EntityEditLayout";
import { ConfirmSheet } from "@/components/modal/ConfirmSheet";
import { colorTreatment } from "@/theme/colorTreatment";
import { settingsShape } from "@/theme/settingsShape";
import { typography } from "@/theme/typography";
import type { ExtendedMD3Theme } from "@/theme/buildPaperTheme";
import type { RootParamList } from "@/navigation/types";
import { garageType, useGaragePalette } from "./appearance";
import { useGarage } from "./GarageProvider";
import { defaultLogTypes, logIcons, type LogType } from "./model";

const icons = Object.keys(logIcons) as (keyof typeof logIcons)[];
const swatches = defaultLogTypes.map(type => ({ color: type.color, label: type.name }));

export function LogPreferencesScreen({ navigation }: NativeStackScreenProps<RootParamList, "LogPreferences">) {
  const colors = useGaragePalette();
  const theme = useTheme<ExtendedMD3Theme>();
  const { data } = useGarage();
  const [editing, setEditing] = React.useState<{ category?: LogType; open: boolean }>();
  const counts = React.useMemo(() => {
    const result = new Map<string, number>();
    for (const entry of data?.logs ?? []) result.set(entry.typeId, (result.get(entry.typeId) ?? 0) + 1);
    return result;
  }, [data?.logs]);

  return <SafeAreaView edges={["top", "bottom"]} style={[styles.screen, { backgroundColor: colors.background }]}>
    <AppBar title="Log types" onBack={navigation.goBack} />
    <SafeAreaView edges={["left", "right"]} style={styles.screen}>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Button mode="contained" buttonColor={colors.accent} textColor={colors.onAccent} icon="plus"
          onPress={() => setEditing({ open: true })}>Add log type</Button>
        <View style={styles.grid}>
          {data?.logTypes.map(category => {
            const count = counts.get(category.id) ?? 0;
            const activity = count === 0 ? "No activity yet" : count === 1 ? "Used once" : `Used ${count} times`;
            const iconColor = colorTreatment(category.color, theme.dark, false, theme.colors.surface).foregroundColor;
            return <Pressable key={category.id} accessibilityRole="button" onPress={() => setEditing({ category, open: true })}
              style={({ pressed }) => [styles.tile, settingsShape(theme), {
                backgroundColor: theme.colors.surface, borderColor: theme.colors.outlineVariant, opacity: pressed ? 0.75 : 1,
              }]}>
              <Icon name={logIcons[category.icon]} size={20} color={iconColor} accessible={false} />
              <View style={styles.grow}>
                <Text numberOfLines={1} style={[typography.bodyBold, { color: theme.colors.onSurface }]}>{category.name}</Text>
                <Text numberOfLines={1} style={[styles.activity, { color: theme.colors.onSurfaceVariant }]}>{activity}</Text>
              </View>
              <Icon name="chevron-right" size={15} color={theme.colors.onSurfaceVariant} style={styles.chevron} />
            </Pressable>;
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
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
  const [retireOpen, setRetireOpen] = React.useState(false);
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
      setRetireOpen(false);
      onDismiss();
    } catch {
      setRetireOpen(false);
      setError(failure);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  return <>
    <EntityEditLayout visible={visible} title={category ? "Edit log type" : "Add log type"} name={name}
      onNameChange={setName} onDismiss={onDismiss} onHidden={onHidden} busy={busy}
      canSave={!!name.trim() && /^#[0-9a-f]{6}$/i.test(color)}
      onSave={() => persist(() => saveLogType({ name, icon, color, fuel }, category?.id), "Couldn’t save this log type.")}
      extraAction={category && (data?.logTypes.length ?? 0) > 1
        ? <Button textColor={colors.muted} disabled={busy} onPress={() => setRetireOpen(true)}>Retire type</Button> : null}>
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
    </EntityEditLayout>
    {category ? <ConfirmSheet visible={retireOpen} title="Retire log type?"
      message={`Existing ${category.name} entries will appear under Other.`} confirmLabel="Retire" busy={busy}
      onDismiss={() => setRetireOpen(false)}
      onConfirm={() => persist(() => retireLogType(category.id), "Couldn’t retire this log type.")} /> : null}
  </>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { width: "100%", maxWidth: 740, alignSelf: "center", padding: 20, gap: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: "2%", rowGap: 8 },
  tile: { width: "49%", minHeight: 58, flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: 16, gap: 8, paddingHorizontal: 10, paddingVertical: 10 },
  activity: { fontSize: 10, opacity: 0.78 },
  chevron: { opacity: 0.4 },
  row: { minHeight: 50, padding: 12, borderWidth: 1, borderRadius: 8, gap: 10, flexDirection: "row", alignItems: "center" },
  dot: { width: 13, height: 13, borderRadius: 7 },
  grow: { flex: 1 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  option: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: 8 },
});

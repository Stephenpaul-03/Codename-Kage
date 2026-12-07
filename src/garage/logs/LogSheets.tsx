import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Button, Switch, TextInput } from "react-native-paper";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InlineDatePicker } from "@/components/datepicker/DatePickerModal";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { formatOdometer, garageType, useGaragePalette } from "../appearance";
import { useGarage } from "../GarageProvider";
import { logIcons, type LogEntry, type LogType } from "../model";
import { formatLogDate, logInput, OdometerWarning, todayLogDate, validateLog, type LogDraft } from "./entries";

export type LogSheetState =
  | { kind: "picker" }
  | { kind: "detail"; entry: LogEntry; category: LogType }
  | { kind: "form"; category: LogType; entry?: LogEntry };

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const formatLogCost = (amount: number) => money.format(amount);

export function LogSheets({ sheet, visible, vehicleId, odometer, categories, onDismiss, onHidden, onMove }: {
  sheet: LogSheetState;
  visible: boolean;
  vehicleId: string;
  odometer: number;
  categories: readonly LogType[];
  onDismiss: () => void;
  onHidden: () => void;
  onMove: (next: LogSheetState) => void;
}) {
  const colors = useGaragePalette();
  const [busy, setBusy] = React.useState(false);

  return <AnimatedPaperModal visible={visible} onDismiss={onDismiss} onHidden={onHidden}
    presentation="sheet" keyboardAware={sheet.kind === "form"} dismissable={!busy}
    contentContainerStyle={[styles.sheet, { backgroundColor: colors.panel }]}>
    <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
      {sheet.kind === "picker" ? <>
        <Text accessibilityRole="header" style={[garageType.title, { color: colors.text }]}>What are you logging?</Text>
        {categories.map(category => <Pressable accessibilityRole="button" key={category.id}
          onPress={() => onMove({ kind: "form", category })}
          style={({ pressed }) => [styles.row, { borderColor: colors.line, backgroundColor: colors.recessed }, pressed && styles.pressed]}>
          <MaterialCommunityIcons name={logIcons[category.icon]} color={colors.text} size={22} />
          <Text style={[garageType.label, styles.expand, { color: colors.text }]}>{category.name}</Text>
          <MaterialCommunityIcons name="chevron-right" color={colors.muted} size={20} />
        </Pressable>)}
        <Button textColor={colors.muted} onPress={onDismiss}>Cancel</Button>
      </> : null}
      {sheet.kind === "detail" ? <LogDetail entry={sheet.entry} category={sheet.category}
        onEdit={() => onMove({ kind: "form", category: sheet.category, entry: sheet.entry })}
        onDismiss={onDismiss} setBusy={setBusy} busy={busy} /> : null}
      {sheet.kind === "form" ? <LogEditor category={sheet.category} entry={sheet.entry}
        vehicleId={vehicleId} odometer={odometer} onDismiss={onDismiss} setBusy={setBusy} busy={busy} /> : null}
    </ScrollView>
  </AnimatedPaperModal>;
}

function LogDetail({ entry, category, onEdit, onDismiss, busy, setBusy }: {
  entry: LogEntry;
  category: LogType;
  onEdit: () => void;
  onDismiss: () => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
}) {
  const colors = useGaragePalette();
  const { removeLog } = useGarage();
  const [error, setError] = React.useState("");
  const fuel = entry.fuel;
  const rows = [
    ["Type", category.name],
    ["Date", formatLogDate(entry.date)],
    ["Odometer", entry.odometer === null ? null : `${formatOdometer(entry.odometer)} km`],
    ["Cost", entry.cost === null ? null : formatLogCost(entry.cost)],
    ["Litres", fuel ? `${formatOdometer(fuel.litres)} L` : null],
    ["Price per litre", fuel && entry.cost !== null ? formatLogCost(entry.cost / fuel.litres) : null],
    ["Full tank", fuel ? (fuel.fullTank ? "Yes" : "No") : null],
    ["Notes", entry.notes || null],
  ] as const;

  function confirmDelete() {
    Alert.alert("Delete log?", "This entry will be removed from this bike’s timeline.", [
      { text: "Cancel", style: "cancel" },
      { text: "Delete log", style: "destructive", onPress: async () => {
        setError("");
        setBusy(true);
        try {
          await removeLog(entry.vehicleId, entry.id);
          onDismiss();
        } catch {
          setError("Couldn’t delete this log. Try again.");
        } finally {
          setBusy(false);
        }
      } },
    ]);
  }

  return <>
    <Text accessibilityRole="header" style={[garageType.title, { color: colors.text }]}>{entry.title || category.name}</Text>
    {rows.filter(([, value]) => value !== null).map(([label, value]) => <View key={label} style={[styles.detail, { borderColor: colors.line }]}>
      <Text style={[garageType.label, { color: colors.muted }]}>{label}</Text>
      <Text selectable style={[garageType.body, { color: colors.text }]}>{value}</Text>
    </View>)}
    {error ? <Text accessibilityRole="alert" style={[garageType.body, { color: colors.text }]}>{error}</Text> : null}
    <View style={styles.actions}>
      <Button onPress={confirmDelete} loading={busy} disabled={busy} textColor={colors.muted}>Delete log</Button>
      <Button onPress={onEdit} disabled={busy} mode="contained" buttonColor={colors.accent} textColor={colors.onAccent}>Edit log</Button>
    </View>
  </>;
}

function LogEditor({ category, entry, vehicleId, odometer, onDismiss, busy, setBusy }: {
  category: LogType;
  entry?: LogEntry;
  vehicleId: string;
  odometer: number;
  onDismiss: () => void;
  busy: boolean;
  setBusy: (value: boolean) => void;
}) {
  const colors = useGaragePalette();
  const { saveLog } = useGarage();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const tablet = useTabletLayout();
  const fuel = entry ? entry.fuel !== null : category.fuel;
  const [draft, setDraft] = React.useState<LogDraft>(() => ({
    date: entry?.date ?? todayLogDate(),
    odometer: entry ? entry.odometer?.toString() ?? "" : (odometer ? odometer.toString() : ""),
    cost: entry?.cost?.toString() ?? "",
    title: entry?.title ?? "",
    notes: entry?.notes ?? "",
    litres: entry?.fuel?.litres.toString() ?? "",
    fullTank: entry?.fuel?.fullTank ?? true,
  }));
  const [error, setError] = React.useState("");
  const [warning, setWarning] = React.useState<number>();
  const [calendarOpen, setCalendarOpen] = React.useState(false);
  const [calendarMonth, setCalendarMonth] = React.useState(0);
  const [calendarYear, setCalendarYear] = React.useState(() => new Date().getFullYear());
  const submitting = React.useRef(false);
  const inputTheme = { colors: { primary: colors.accent, onSurface: colors.text, onSurfaceVariant: colors.muted, background: colors.panel } };
  const sharedInput = { mode: "outlined" as const, outlineColor: colors.line, theme: inputTheme, editable: !busy };

  function change<K extends keyof LogDraft>(key: K, value: LogDraft[K]) {
    setError("");
    if (key === "date" || key === "odometer") setWarning(undefined);
    setDraft(current => ({ ...current, [key]: value }));
  }

  function openCalendar() {
    Keyboard.dismiss();
    const [year, month] = draft.date.split("-").map(Number);
    setCalendarYear(year);
    setCalendarMonth(month - 1);
    setCalendarOpen(true);
  }

  async function submit() {
    if (submitting.current) return;
    const input = logInput(draft, fuel);
    const validation = validateLog(input, fuel);
    if (validation) {
      setError(validation);
      return;
    }
    setError("");
    submitting.current = true;
    setBusy(true);
    try {
      await saveLog(vehicleId, category.id, input, entry?.id, warning);
      Keyboard.dismiss();
      onDismiss();
    } catch (error) {
      if (error instanceof OdometerWarning) setWarning(error.previous);
      else setError("Couldn’t save this log. Your changes are still here.");
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return <>
    <Text accessibilityRole="header" style={[garageType.title, { color: colors.text }]}>
      {entry ? "Edit" : "New"} {category.name.toLocaleLowerCase()} log
    </Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`Date, ${formatLogDate(draft.date)}`}
      disabled={busy} onPress={openCalendar} style={[styles.row, { borderColor: colors.line }]}>
      <MaterialCommunityIcons name="calendar-outline" color={colors.muted} size={21} />
      <Text style={[garageType.label, styles.expand, { color: colors.text }]}>{formatLogDate(draft.date)}</Text>
      <MaterialCommunityIcons name="chevron-down" color={colors.muted} size={20} />
    </Pressable>
    <TextInput {...sharedInput} label={fuel ? "Odometer (km)" : "Odometer (km, optional)"}
      inputMode="decimal" value={draft.odometer} onChangeText={value => change("odometer", value)} maxLength={14} />
    {fuel ? <>
      <TextInput {...sharedInput} label="Litres" inputMode="decimal"
        value={draft.litres} onChangeText={value => change("litres", value)} maxLength={12} />
      <View style={[styles.row, { borderColor: colors.line }]}>
        <Text style={[garageType.label, styles.expand, { color: colors.text }]}>Filled to full tank</Text>
        <Switch accessibilityLabel="Filled to full tank" value={draft.fullTank} disabled={busy}
          color={colors.accent} onValueChange={value => change("fullTank", value)} />
      </View>
    </> : <TextInput {...sharedInput} label="Title" value={draft.title}
      onChangeText={value => change("title", value)} maxLength={120} />}
    <TextInput {...sharedInput} label="Cost (₹, optional)" inputMode="decimal"
      value={draft.cost} onChangeText={value => change("cost", value)} maxLength={14} />
    <TextInput {...sharedInput} label="Notes" value={draft.notes} multiline
      onChangeText={value => change("notes", value)} maxLength={4000} />
    {warning !== undefined ? <Text accessibilityRole="alert" style={[garageType.body, { color: colors.accent }]}>
      This is lower than an earlier reading of {formatOdometer(warning)} km. Save anyway if it’s correct.
    </Text> : null}
    {error ? <Text accessibilityRole="alert" style={[garageType.body, { color: colors.text }]}>{error}</Text> : null}
    <View style={styles.actions}>
      <Button textColor={colors.muted} disabled={busy} onPress={onDismiss}>Cancel</Button>
      <Button mode="contained" buttonColor={colors.accent} textColor={colors.onAccent} disabled={busy}
        loading={busy} onPress={submit}>{warning !== undefined ? "Save anyway" : "Save log"}</Button>
    </View>
    <InlineDatePicker visible={calendarOpen} onDismiss={() => setCalendarOpen(false)} date={draft.date}
      onDateChange={value => change("date", value)} isMobileLayout={!tablet} width={width} bottom={insets.bottom}
      calendarMonth={calendarMonth} calendarYear={calendarYear} onMonthChange={setCalendarMonth} onYearChange={setCalendarYear}
      showSummaryCard />
  </>;
}

const styles = StyleSheet.create({
  sheet: { maxHeight: "92%", borderTopLeftRadius: 14, borderTopRightRadius: 14, overflow: "hidden" },
  scroll: { flexShrink: 1 },
  content: { padding: 22, gap: 12 },
  row: { minHeight: 48, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  expand: { flex: 1 },
  pressed: { opacity: 0.75 },
  detail: { borderTopWidth: 1, paddingTop: 10, gap: 3 },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", alignItems: "center", gap: 6 },
});

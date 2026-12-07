import React from "react";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button, TextInput } from "react-native-paper";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { formatOdometer, garageType, useGaragePalette } from "../appearance";
import { GarageDateField } from "../GarageDateField";
import { useGarage } from "../GarageProvider";
import { formatLogDate } from "../logs/entries";
import type { Vehicle, VehicleDocument } from "../model";
import { formatLogCost } from "../preferences";
import { documentsByExpiry, expiryDays, type vehicleInsights } from "./metrics";

const tabs = ["Insights", "Docs", "Info"] as const;

export function VehicleOverview({ vehicle, insights, logCount, onClose, onManage, onSwitch }: {
  vehicle: Vehicle;
  insights: ReturnType<typeof vehicleInsights>;
  logCount: number;
  onClose: () => void;
  onManage: () => void;
  onSwitch: () => void;
}) {
  const colors = useGaragePalette();
  const { data } = useGarage();
  const [tab, setTab] = React.useState<(typeof tabs)[number]>("Insights");
  const currency = data?.currencySymbol;
  const mileage = (value: number | null) => value === null ? "—" : `${value.toFixed(1)} km/l`;
  const metrics = [
    ["Average mileage", mileage(insights.averageMileage)],
    ["Last mileage", mileage(insights.lastMileage)],
    ["Total spent", formatLogCost(insights.totalSpent, currency)],
    ["This month", formatLogCost(insights.monthSpent, currency)],
    ["Cost per km", insights.costPerKm === null ? "—" : formatLogCost(insights.costPerKm, currency)],
    ["Distance since added", `${formatOdometer(insights.distance)} km`],
  ];
  const fields = [
    ["Model", vehicle.model],
    ["Model year", vehicle.year?.toString()],
    ["Registration", vehicle.registration],
    ["Starting odometer", `${formatOdometer(vehicle.startingOdometer)} km`],
    ["Log entries", logCount.toString()],
  ];

  return <View accessibilityViewIsModal style={[styles.drawer, { backgroundColor: colors.background }]}>
    <View style={styles.heading}>
      <Text accessibilityRole="header" style={[garageType.title, styles.grow, { color: colors.text }]}>{vehicle.name}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Close vehicle overview" onPress={onClose} style={styles.close}>
        <Icon name="close" size={23} color={colors.text} />
      </Pressable>
    </View>
    <View accessibilityRole="tablist" style={styles.tabs}>
      {tabs.map(item => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: tab === item }}
        onPress={() => setTab(item)} style={[styles.tab, { backgroundColor: tab === item ? colors.accent : colors.panel, borderColor: colors.line }]}>
        <Text style={[garageType.label, { color: tab === item ? colors.onAccent : colors.text }]}>{item}</Text>
      </Pressable>)}
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.body}>
      {tab === "Insights" ? <>
        <View style={styles.grid}>
          {metrics.map(([label, value]) => <View key={label} style={[styles.metric, { borderColor: colors.line, backgroundColor: colors.panel }]}>
            <Text style={[garageType.label, { color: colors.muted }]}>{label}</Text>
            <Text style={[garageType.title, { color: colors.text }]}>{value}</Text>
          </View>)}
        </View>
        {insights.averageMileage === null ? <Text style={[garageType.body, { color: colors.muted }]}>
          Log two full-tank fills at different odometer readings to see mileage. Partial fills between them count toward the litres used.
        </Text> : null}
      </> : null}
      {tab === "Docs" ? <Documents vehicleId={vehicle.id} /> : null}
      {tab === "Info" ? <>
        {fields.filter(([, value]) => value).map(([label, value]) => <View key={label} style={[styles.field, { borderColor: colors.line }]}>
          <Text style={[garageType.label, { color: colors.muted }]}>{label}</Text>
          <Text style={[garageType.body, { color: colors.text }]}>{value}</Text>
        </View>)}
        <Button mode="outlined" textColor={colors.accent} onPress={onManage}>Manage bike</Button>
      </> : null}
    </ScrollView>
    <View style={[styles.footer, { borderColor: colors.line }]}>
      <Button textColor={colors.accent} icon="motorbike" onPress={onSwitch}>Switch bike</Button>
    </View>
  </View>;
}

function Documents({ vehicleId }: { vehicleId: string }) {
  const colors = useGaragePalette();
  const { data } = useGarage();
  const [editor, setEditor] = React.useState<{ document?: VehicleDocument; open: boolean }>();
  const documents = documentsByExpiry(data?.documents.filter(doc => doc.vehicleId === vehicleId) ?? []);

  return <>
    <Button mode="contained" buttonColor={colors.accent} textColor={colors.onAccent}
      icon="plus" onPress={() => setEditor({ open: true })}>Add document</Button>
    {documents.length ? documents.map(document => {
      const days = document.expiry ? expiryDays(document.expiry) : null;
      const status = days === null ? "No expiry" : days < 0 ? "Expired" : days === 0 ? "Expires today"
        : days === 1 ? "Expires tomorrow" : days <= 30 ? `Expires in ${days} days` : "Expires";
      return <Pressable key={document.id} accessibilityRole="button" onPress={() => setEditor({ document, open: true })}
        style={[styles.doc, { borderColor: colors.line, backgroundColor: colors.panel }]}>
        <Icon name="file-document-outline" size={21} color={colors.muted} />
        <View style={styles.grow}>
          <Text style={[garageType.label, { color: colors.text }]}>{document.name}</Text>
          <Text style={[garageType.body, { color: days !== null && days <= 30 ? colors.accent : colors.muted }]}>
            {status}{document.expiry ? ` · ${formatLogDate(document.expiry)}` : ""}
          </Text>
        </View>
      </Pressable>;
    }) : <Text style={[garageType.body, { color: colors.muted }]}>Add insurance, PUC, or registration details to track their expiry dates.</Text>}
    {editor ? <DocumentEditor vehicleId={vehicleId} document={editor.document} visible={editor.open}
      onDismiss={() => setEditor(current => current && { ...current, open: false })}
      onHidden={() => setEditor(undefined)} /> : null}
  </>;
}

function DocumentEditor({ vehicleId, document, visible, onDismiss, onHidden }: {
  vehicleId: string;
  document?: VehicleDocument;
  visible: boolean;
  onDismiss: () => void;
  onHidden: () => void;
}) {
  const colors = useGaragePalette();
  const { saveDocument, removeDocument } = useGarage();
  const [name, setName] = React.useState(document?.name ?? "");
  const [expiry, setExpiry] = React.useState(document?.expiry ?? null);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const pending = React.useRef(false);
  async function persist(operation: () => Promise<void>, failure: string) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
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

  return <AnimatedPaperModal visible={visible} onDismiss={onDismiss} onHidden={onHidden}
    presentation="sheet" dismissable={!busy} keyboardAware
    contentContainerStyle={[styles.sheet, { backgroundColor: colors.panel }]}>
    <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent} keyboardShouldPersistTaps="handled">
      <Text accessibilityRole="header" style={[garageType.title, { color: colors.text }]}>{document ? "Edit document" : "Add document"}</Text>
      <TextInput label="Document name" mode="outlined" maxLength={100} value={name} onChangeText={setName} editable={!busy}
        outlineColor={colors.line} theme={{ colors: { primary: colors.accent, background: colors.panel, onSurface: colors.text } }} />
      <GarageDateField label="Expiry date (optional)" value={expiry} disabled={busy} onChange={setExpiry} />
      {expiry ? <Button textColor={colors.muted} disabled={busy} onPress={() => setExpiry(null)}>Clear expiry</Button> : null}
      {error ? <Text accessibilityRole="alert" style={[garageType.body, { color: colors.text }]}>{error}</Text> : null}
      <View style={styles.actions}>
        {document ? <Button disabled={busy} textColor={colors.muted} onPress={() => {
          Alert.alert("Remove document?", document.name, [
            { text: "Cancel", style: "cancel" },
            { text: "Remove", style: "destructive", onPress: () => persist(
              () => removeDocument(vehicleId, document.id), "Couldn’t remove this document.",
            ) },
          ]);
        }}>Remove</Button> : null}
        <Button textColor={colors.muted} disabled={busy} onPress={onDismiss}>Cancel</Button>
        <Button mode="contained" buttonColor={colors.accent} textColor={colors.onAccent} disabled={busy || !name.trim()}
          onPress={() => persist(() => saveDocument(vehicleId, name, expiry, document?.id), "Couldn’t save this document.")}>Save</Button>
      </View>
    </ScrollView>
  </AnimatedPaperModal>;
}

const styles = StyleSheet.create({
  drawer: { flex: 1 },
  heading: { paddingHorizontal: 16, paddingTop: 10, flexDirection: "row", alignItems: "center", gap: 10 },
  grow: { flex: 1 },
  close: { width: 48, height: 48, alignItems: "center", justifyContent: "center" },
  tabs: { flexDirection: "row", gap: 6, paddingHorizontal: 16, paddingVertical: 10 },
  tab: { flex: 1, minHeight: 44, justifyContent: "center", alignItems: "center", borderRadius: 8, borderWidth: 1 },
  body: { padding: 16, gap: 12 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  metric: { flexBasis: "46%", flexGrow: 1, gap: 4, padding: 10, borderWidth: 1, borderRadius: 8 },
  field: { gap: 4, paddingVertical: 8, borderBottomWidth: 1 },
  footer: { borderTopWidth: 1, padding: 8 },
  doc: { borderWidth: 1, borderRadius: 8, flexDirection: "row", gap: 9, alignItems: "center", padding: 12 },
  sheet: { maxHeight: "92%", borderTopLeftRadius: 14, borderTopRightRadius: 14, overflow: "hidden" },
  sheetScroll: { flexShrink: 1 },
  sheetContent: { padding: 22, gap: 12 },
  actions: { flexDirection: "row", flexWrap: "wrap", justifyContent: "flex-end", gap: 6 },
});

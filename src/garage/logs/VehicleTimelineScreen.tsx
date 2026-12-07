import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Keyboard, Pressable, ScrollView, SectionList, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { UniversalSearchBar } from "@/components/UniversalSearchBar";
import type { RootParamList } from "@/navigation/types";
import { formatOdometer, garageType, useGaragePalette } from "../appearance";
import { useGarage } from "../GarageProvider";
import { currentOdometer, logIcons, type LogEntry } from "../model";
import { formatLogDate, timelineSections, typeForLog } from "./entries";
import { formatLogCost, LogSheets, type LogSheetState } from "./LogSheets";

export function VehicleTimelineScreen({ navigation, route }: NativeStackScreenProps<RootParamList, "Vehicle">) {
  const colors = useGaragePalette();
  const { data } = useGarage();
  const { id } = route.params;
  const vehicle = data?.vehicles.find(bike => bike.id === id);
  const entries = React.useMemo(() => data?.logs.filter(entry => entry.vehicleId === id) ?? [], [data?.logs, id]);
  const types = data?.logTypes;
  const [search, setSearch] = React.useState("");
  const [category, setCategory] = React.useState<string | null>(null);
  const sections = React.useMemo(() => timelineSections(entries, types ?? [], category, search), [entries, types, category, search]);
  const [sheet, setSheet] = React.useState<LogSheetState | null>(null);
  const [closing, setClosing] = React.useState(false);
  const pendingSheet = React.useRef<LogSheetState | null>(null);

  function transitionSheet(next: LogSheetState | null) {
    if (closing) return;
    pendingSheet.current = next;
    setClosing(true);
  }

  function finishTransition() {
    setSheet(pendingSheet.current);
    pendingSheet.current = null;
    setClosing(false);
  }

  if (!vehicle) return <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
    <View style={styles.content}>
      <Pressable accessibilityRole="button" onPress={() => navigation.popTo("Garage")} style={styles.back}>
        <MaterialCommunityIcons name="arrow-left" size={22} color={colors.text} />
        <Text style={[garageType.label, { color: colors.text }]}>Garage</Text>
      </Pressable>
      <Text style={[garageType.body, { color: colors.muted }]}>This bike is no longer in the Garage.</Text>
    </View>
  </SafeAreaView>;

  const reading = currentOdometer(vehicle, entries);
  const filters = [{ id: null, name: "All" }, ...(types ?? [])];

  function openEntry(entry: LogEntry) {
    Keyboard.dismiss();
    setSheet({ kind: "detail", entry, category: typeForLog(types ?? [], entry.typeId) });
  }

  return <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
    <View style={styles.layout}>
      <View style={[styles.topBar, { borderColor: colors.line }]}>
        <Pressable accessibilityRole="button" onPress={() => navigation.popTo("Garage")} style={styles.back}>
          <MaterialCommunityIcons name="arrow-left" size={22} color={colors.text} />
          <Text style={[garageType.label, { color: colors.text }]}>Garage</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => navigation.navigate("VehicleDetails", { id })} style={styles.back}>
          <MaterialCommunityIcons name="information-outline" size={20} color={colors.text} />
          <Text style={[garageType.label, { color: colors.text }]}>Bike details</Text>
        </Pressable>
      </View>
      <SectionList sections={sections} keyExtractor={entry => entry.id} stickySectionHeadersEnabled
        contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
        ListHeaderComponent={<View style={styles.header}>
          <Text accessibilityRole="header" style={[garageType.heading, { color: colors.text }]}>{vehicle.name}</Text>
          <View style={[styles.meter, { borderColor: colors.line, backgroundColor: colors.panel }]}>
            <MaterialCommunityIcons name="speedometer" size={25} color={colors.accent} />
            <View style={styles.expand}>
              <Text style={[garageType.label, { color: colors.muted }]}>Odometer</Text>
              <Text style={[garageType.reading, styles.meterValue, { color: colors.text }]}>{formatOdometer(reading)} km</Text>
            </View>
          </View>
          <UniversalSearchBar value={search} onChangeText={setSearch} bg={colors.recessed}
            iconColor={colors.muted} placeholder="Search logs" containerStyle={styles.search} />
          <ScrollView horizontal accessibilityLabel="Log type filters" keyboardShouldPersistTaps="handled"
            showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
            {filters.map(filter => {
              const selected = category === filter.id;
              return <Pressable key={filter.id ?? "all"} accessibilityRole="button" accessibilityState={{ selected }}
                onPress={() => setCategory(filter.id)}
                style={[styles.filter, { borderColor: selected ? colors.accent : colors.line, backgroundColor: selected ? colors.accent : colors.panel }]}>
                <Text style={[garageType.label, { color: selected ? colors.onAccent : colors.text }]}>{filter.name}</Text>
              </Pressable>;
            })}
          </ScrollView>
        </View>}
        ListEmptyComponent={<View style={[styles.empty, { borderColor: colors.line, backgroundColor: colors.panel }]}>
          <Text style={[garageType.title, { color: colors.text }]}>{entries.length ? "No matching logs" : "No logs yet"}</Text>
          {entries.length ? <Pressable accessibilityRole="button" onPress={() => { setSearch(""); setCategory(null); }} style={styles.back}>
            <Text style={[garageType.label, { color: colors.accent }]}>Clear filters and search</Text>
          </Pressable> : <Text style={[garageType.body, { color: colors.muted }]}>Add your first fill-up or service to start this bike’s history.</Text>}
        </View>}
        renderSectionHeader={({ section }) => <Text accessibilityRole="header"
          style={[garageType.label, styles.month, { color: colors.muted, backgroundColor: colors.background }]}>{section.title}</Text>}
        renderItem={({ item }) => {
          const type = typeForLog(types ?? [], item.typeId);
          const title = item.title || type.name;
          const detail = [formatLogDate(item.date), item.odometer === null ? null : `${formatOdometer(item.odometer)} km`].filter(Boolean).join(" · ");
          return <View style={[styles.timeline, { borderColor: colors.line }]}>
            <View style={[styles.dot, { backgroundColor: type.color }]} />
            <Pressable accessibilityRole="button" accessibilityLabel={`View log: ${title}, ${detail}`}
              onPress={() => openEntry(item)}
              style={({ pressed }) => [styles.entry, { backgroundColor: colors.panel, borderColor: colors.line }, pressed && styles.pressed]}>
              <MaterialCommunityIcons name={logIcons[type.icon]} color={colors.text} size={22} />
              <View style={styles.expand}>
                <Text style={[garageType.label, { color: colors.text }]}>{title}</Text>
                <Text style={[garageType.body, { color: colors.muted }]}>{detail}</Text>
              </View>
              {item.cost !== null ? <Text style={[garageType.label, styles.cost, { color: colors.text }]}>{formatLogCost(item.cost)}</Text> : null}
            </Pressable>
          </View>;
        }}
      />
      <Pressable accessibilityRole="button" onPress={() => { Keyboard.dismiss(); setSheet({ kind: "picker" }); }}
        style={({ pressed }) => [styles.add, { backgroundColor: colors.accent }, pressed && styles.pressed]}>
        <MaterialCommunityIcons name="plus" size={23} color={colors.onAccent} />
        <Text style={[garageType.label, { color: colors.onAccent }]}>Add log</Text>
      </Pressable>
      {sheet ? <LogSheets sheet={sheet} visible={!closing} vehicleId={id} odometer={reading} categories={types ?? []}
        onDismiss={() => transitionSheet(null)} onHidden={finishTransition} onMove={transitionSheet} /> : null}
    </View>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  layout: { flex: 1, width: "100%", maxWidth: 740, alignSelf: "center" },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 90 },
  topBar: { marginHorizontal: 20, borderBottomWidth: 1, flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap" },
  header: { gap: 12, paddingBottom: 10 },
  back: { minHeight: 48, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 6 },
  meter: { minHeight: 80, padding: 14, borderRadius: 8, borderWidth: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  meterValue: { marginTop: 4, fontSize: 35, lineHeight: 38 },
  search: { marginHorizontal: 0 },
  filters: { gap: 8 },
  filter: { minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderWidth: 1, borderRadius: 8 },
  month: { paddingTop: 14, paddingBottom: 8, textTransform: "uppercase", letterSpacing: 1 },
  timeline: { borderLeftWidth: 1, marginLeft: 5, paddingLeft: 12, paddingBottom: 8 },
  dot: { position: "absolute", top: 25, left: -5, width: 9, height: 9, borderRadius: 5 },
  entry: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 60, borderWidth: 1, borderRadius: 8, padding: 11 },
  empty: { borderWidth: 1, borderRadius: 8, padding: 16, gap: 5 },
  expand: { flex: 1 },
  cost: { maxWidth: "38%", textAlign: "right" },
  add: { position: "absolute", right: 20, bottom: 14, minHeight: 48, paddingHorizontal: 16, borderRadius: 8, alignItems: "center", flexDirection: "row", gap: 7 },
  pressed: { opacity: 0.75 },
});

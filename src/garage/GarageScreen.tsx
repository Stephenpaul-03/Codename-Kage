import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { RootParamList } from "@/navigation/types";
import { formatOdometer, garageType, useGaragePalette } from "./appearance";
import { useGarage } from "./GarageProvider";
import { currentOdometer } from "./model";
import { vehiclePhotoUri } from "./photos";
import { VehicleEditor } from "./VehicleEditor";
import { GarageSpinView } from "./spin/GarageSpinView";
import type { GarageView } from "./spin/model";
import { VehiclePhoto } from "./VehiclePhoto";

export function GarageScreen({ navigation }: NativeStackScreenProps<RootParamList, "Garage">) {
  const colors = useGaragePalette();
  const { data, select, setGarageView } = useGarage();
  const view = data?.garageView ?? "2d";
  const [changingView, setChangingView] = React.useState(false);
  const [editor, setEditor] = React.useState<"open" | "closing" | null>(null);
  const [opening, setOpening] = React.useState<string | null>(null);
  const openingId = React.useRef<string | null>(null);
  const nextVehicle = React.useRef<string | null>(null);
  const [error, setError] = React.useState("");

  async function openBike(id: string) {
    if (openingId.current) return;
    openingId.current = id;
    setOpening(id);
    setError("");
    try {
      await select(id);
      navigation.navigate("Vehicle", { id });
    } catch {
      setError("Couldn’t open this bike. Try again.");
    } finally {
      openingId.current = null;
      setOpening(null);
    }
  }

  async function changeView(mode: GarageView) {
    if (changingView || mode === view) return;
    setChangingView(true);
    setError("");
    try {
      await setGarageView(mode);
    } catch {
      setError("Couldn’t change the Garage view. Try again.");
    } finally {
      setChangingView(false);
    }
  }

  const header = <View style={styles.header}>
    <View style={[styles.headerRow, { borderBottomColor: colors.line }]}>
      <Text accessibilityRole="header" style={[garageType.heading, styles.heading, { color: colors.text }]}>Garage</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Open settings" onPress={() => navigation.navigate("Settings")}
        style={({ pressed }) => [styles.settings, { borderColor: colors.line }, pressed && styles.pressed]}>
        <MaterialCommunityIcons name="cog-outline" size={23} color={colors.text} />
      </Pressable>
    </View>
    <View style={styles.toolbar}>
      <View style={[styles.modes, { borderColor: colors.line }]}>
        {(["2d", "3d"] as const).map(mode => <Pressable key={mode} accessibilityRole="button"
          accessibilityState={{ selected: view === mode }} disabled={changingView || !!opening}
          onPress={() => changeView(mode)}
          style={[styles.mode, view === mode && { backgroundColor: colors.accent }]}>
          <Text style={[garageType.label, { color: view === mode ? colors.onAccent : colors.text }]}>{mode.toUpperCase()}</Text>
        </Pressable>)}
      </View>
      <Pressable accessibilityRole="button" onPress={() => setEditor("open")} disabled={!!opening}
        style={({ pressed }) => [styles.add, { backgroundColor: colors.accent }, pressed && styles.pressed]}>
        <MaterialCommunityIcons name="plus" size={22} color={colors.onAccent} />
        <Text style={[garageType.label, { color: colors.onAccent }]}>Add bike</Text>
      </Pressable>
    </View>
    {error ? <Text accessibilityRole="alert" style={[garageType.body, { color: colors.text }]}>{error}</Text> : null}
  </View>;

  return <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
    {view === "3d" ? <>
      <View style={styles.spinHeader}>{header}</View>
      <GarageSpinView opening={opening} onOpen={openBike} />
    </> : <FlatList data={data?.vehicles ?? []} keyExtractor={vehicle => vehicle.id}
      contentContainerStyle={styles.content}
      ListHeaderComponent={header}
      ListEmptyComponent={<View style={[styles.empty, { borderColor: colors.line, backgroundColor: colors.panel }]}>
        <MaterialCommunityIcons name="motorbike" size={44} color={colors.accent} />
        <Text style={[garageType.title, { color: colors.text }]}>Your garage is empty</Text>
        <Text style={[garageType.body, { color: colors.muted }]}>Add a bike to keep its mileage and service history in one place.</Text>
      </View>}
      renderItem={({ item }) => {
        const details = [item.model, item.year, item.registration].filter(Boolean).join(" · ");
        const reading = formatOdometer(currentOdometer(item, data?.logs ?? []));
        return <Pressable accessibilityRole="button" accessibilityLabel={`Open ${item.name}`}
          accessibilityHint={`${reading} kilometres`}
          disabled={!!opening} onPress={() => openBike(item.id)}
          style={({ pressed }) => [styles.card, { backgroundColor: colors.panel, borderColor: colors.line }, pressed && styles.pressed]}>
          <VehiclePhoto uri={vehiclePhotoUri(item.photoName)} label={`Photo of ${item.name}`} />
          <View style={[styles.cardBody, { borderTopColor: colors.line }]}>
            <View style={styles.heading}>
              <Text style={[garageType.title, { color: colors.text }]}>{item.name}</Text>
              {details ? <Text style={[garageType.body, { color: colors.muted }]}>{details}</Text> : null}
              <Text style={[garageType.reading, styles.reading, { color: colors.accent }]}>
                {reading} km
              </Text>
            </View>
            {opening === item.id ? <ActivityIndicator color={colors.accent} /> : (
              <MaterialCommunityIcons name="chevron-right" size={25} color={colors.muted} />
            )}
          </View>
        </Pressable>;
      }}
    />}
    {editor ? <VehicleEditor visible={editor === "open"} onDismiss={() => setEditor("closing")}
      onSaved={vehicle => { nextVehicle.current = vehicle.id; setEditor("closing"); }}
      onHidden={() => {
        setEditor(null);
        const id = nextVehicle.current;
        nextVehicle.current = null;
        if (id) navigation.navigate("Vehicle", { id });
      }} /> : null}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: "100%", maxWidth: 740, alignSelf: "center", padding: 20, gap: 18 },
  header: { gap: 12 },
  spinHeader: { alignSelf: "center", width: "100%", maxWidth: 1100, padding: 20, paddingBottom: 8 },
  toolbar: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 10 },
  modes: { flexDirection: "row", borderWidth: 1, borderRadius: 8, overflow: "hidden" },
  mode: { minWidth: 56, minHeight: 46, alignItems: "center", justifyContent: "center" },
  headerRow: { flexDirection: "row", alignItems: "center", gap: 16, borderBottomWidth: 1, paddingBottom: 8 },
  heading: { flex: 1 },
  settings: { width: 48, height: 48, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: 8 },
  add: { alignSelf: "flex-start", minHeight: 48, paddingHorizontal: 16, borderRadius: 8, alignItems: "center", flexDirection: "row", gap: 7 },
  empty: { borderWidth: 1, borderRadius: 10, gap: 9, alignItems: "flex-start", padding: 22 },
  card: { borderWidth: 1, borderRadius: 10, overflow: "hidden" },
  cardBody: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderTopWidth: 1 },
  reading: { marginTop: 6 },
  pressed: { opacity: 0.75 },
});

import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import type { RootParamList } from "@/navigation/types";
import { formatOdometer, garageType, useGaragePalette } from "./appearance";
import { useGarage } from "./GarageProvider";
import { currentOdometer } from "./model";
import { vehiclePhotoUri } from "./photos";
import { VehicleEditor } from "./VehicleEditor";
import { VehiclePhoto } from "./VehiclePhoto";

export function VehicleDetailsScreen({ navigation, route }: NativeStackScreenProps<RootParamList, "VehicleDetails">) {
  const colors = useGaragePalette();
  const { data, remove } = useGarage();
  const vehicle = data?.vehicles.find(item => item.id === route.params.id);
  const [editor, setEditor] = React.useState<"open" | "closing" | null>(null);
  const [removing, setRemoving] = React.useState(false);
  const [error, setError] = React.useState("");

  function confirmDelete() {
    if (!vehicle || removing) return;
    const { id, name } = vehicle;
    Alert.alert("Delete bike?", `${name} and its history will be permanently removed from this device.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete bike", style: "destructive", onPress: async () => {
        setRemoving(true);
        setError("");
        try {
          await remove(id);
          navigation.popTo("Garage");
        } catch {
          setRemoving(false);
          setError("Couldn’t delete this bike. Try again.");
        }
      } },
    ]);
  }

  const details = vehicle ? [
    { name: "Model", value: vehicle.model },
    { name: "Model year", value: vehicle.year?.toString() },
    { name: "Registration", value: vehicle.registration },
  ].filter(row => row.value) : [];

  return <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
    <ScrollView contentContainerStyle={styles.content}>
      <Pressable accessibilityRole="button" onPress={() => navigation.goBack()} style={styles.action}>
        <MaterialCommunityIcons name="arrow-left" size={22} color={colors.text} />
        <Text style={[garageType.label, { color: colors.text }]}>Timeline</Text>
      </Pressable>
      {vehicle ? <>
        <Text accessibilityRole="header" style={[garageType.heading, { color: colors.text }]}>{vehicle.name}</Text>
        <View style={[styles.panel, { borderColor: colors.line, backgroundColor: colors.panel }]}>
          <VehiclePhoto uri={vehiclePhotoUri(vehicle.photoName)} label={`Photo of ${vehicle.name}`} />
          <View style={[styles.reading, { borderColor: colors.line }]}>
            <Text style={[garageType.label, { color: colors.muted }]}>Odometer</Text>
            <Text style={[garageType.reading, { color: colors.accent }]}>{formatOdometer(currentOdometer(vehicle, data?.logs ?? []))} km</Text>
          </View>
          {details.map(row => <View key={row.name} style={[styles.detail, { borderColor: colors.line }]}>
            <Text style={[garageType.label, { color: colors.muted }]}>{row.name}</Text>
            <Text style={[garageType.body, styles.value, { color: colors.text }]}>{row.value}</Text>
          </View>)}
        </View>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" disabled={removing} onPress={() => setEditor("open")}
            style={({ pressed }) => [styles.action, styles.edit, { borderColor: colors.line }, pressed && styles.pressed]}>
            <MaterialCommunityIcons name="pencil-outline" size={21} color={colors.accent} />
            <Text style={[garageType.label, { color: colors.accent }]}>Edit bike</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: removing, busy: removing }}
            disabled={removing} onPress={confirmDelete}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}>
            <MaterialCommunityIcons name="trash-can-outline" size={21} color={colors.muted} />
            <Text style={[garageType.label, { color: colors.muted }]}>{removing ? "Deleting…" : "Delete bike"}</Text>
          </Pressable>
        </View>
        {error ? <Text accessibilityRole="alert" style={[garageType.body, { color: colors.text }]}>{error}</Text> : null}
      </> : <Text style={[garageType.body, { color: colors.muted }]}>This bike is no longer in the Garage.</Text>}
    </ScrollView>
    {vehicle && editor ? <VehicleEditor vehicle={vehicle} visible={editor === "open"}
      onDismiss={() => setEditor("closing")} onSaved={() => setEditor("closing")} onHidden={() => setEditor(null)} /> : null}
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { width: "100%", maxWidth: 740, alignSelf: "center", padding: 20, gap: 14 },
  panel: { borderWidth: 1, borderRadius: 10, overflow: "hidden" },
  detail: { borderTopWidth: 1, paddingHorizontal: 16, paddingVertical: 12, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 18 },
  value: { flexShrink: 1, textAlign: "right" },
  reading: { borderTopWidth: 1, padding: 16, gap: 4 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 14 },
  action: { minHeight: 48, alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 7 },
  edit: { borderWidth: 1, borderRadius: 8, paddingHorizontal: 12 },
  pressed: { opacity: 0.75 },
});

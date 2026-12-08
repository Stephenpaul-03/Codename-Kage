import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState } from "@/components/EmptyStates";
import { AppBar, AppBarAction } from "@/components/layout/AppBar";
import type { RootParamList } from "@/navigation/types";
import { formatOdometer, garageType, useGaragePalette } from "./appearance";
import { useGarage } from "./GarageProvider";
import { currentOdometer } from "./model";
import { vehiclePhotoUri } from "./photos";
import { VehicleEditor } from "./VehicleEditor";
import { VehiclePhoto } from "./VehiclePhoto";

export function GarageScreen({ navigation }: NativeStackScreenProps<RootParamList, "Garage">) {
  const colors = useGaragePalette();
  const { data, select } = useGarage();
  const vehicles = data?.vehicles ?? [];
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

  return <SafeAreaView edges={["top", "bottom"]} style={[styles.screen, { backgroundColor: colors.background }]}>
    <AppBar title="Garage" actions={<>
      <AppBarAction icon="plus" label="Add bike" text="Add bike" filled disabled={!!opening} onPress={() => setEditor("open")} />
      <AppBarAction icon="cog-outline" label="Open settings" onPress={() => navigation.navigate("Settings")} />
    </>} />
    {error ? <Text accessibilityRole="alert" style={[garageType.body, styles.error, { color: colors.text }]}>{error}</Text> : null}
    <SafeAreaView edges={["left", "right"]} style={styles.screen}>
      {vehicles.length === 0 ? <View style={styles.empty}>
        <EmptyState icon="motorbike" title="Your garage is empty" subtitle="Add a bike to start its mileage and service history." />
      </View> : <FlatList data={vehicles} keyExtractor={vehicle => vehicle.id} contentContainerStyle={styles.content}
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
    </SafeAreaView>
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
  heading: { flex: 1 },
  error: { paddingHorizontal: 20, paddingTop: 12, alignSelf: "center" },
  empty: { flex: 1, justifyContent: "center", alignItems: "center" },
  card: { borderWidth: 1, borderRadius: 10, overflow: "hidden" },
  cardBody: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderTopWidth: 1 },
  reading: { marginTop: 6 },
  pressed: { opacity: 0.75 },
});

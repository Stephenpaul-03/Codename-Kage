import React from "react";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { useIsFocused } from "@react-navigation/native";
import * as ImagePicker from "expo-image-picker";
import { ActivityIndicator, Alert, AppState, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Button } from "react-native-paper";
import { useReducedMotion } from "react-native-reanimated";
import { AnimatedPaperModal } from "@/components/modal/modal";
import { formatOdometer, garageType, useGaragePalette } from "../appearance";
import { useGarage } from "../GarageProvider";
import { currentOdometer, type Vehicle } from "../model";
import { maxSpinFrames, minSpinFrames } from "./model";
import { SpinStage } from "./SpinStage";

export function GarageSpinView({ opening, onOpen }: {
  opening: string | null;
  onOpen: (id: string) => void;
}) {
  const colours = useGaragePalette();
  const { data } = useGarage();
  const vehicles = data?.vehicles ?? [];
  const [preview, setPreview] = React.useState(data?.selectedVehicleId);
  const index = Math.max(0, vehicles.findIndex(vehicle => vehicle.id === preview));
  const vehicle = vehicles[index];
  const focused = useIsFocused();
  const reducedMotion = useReducedMotion();
  const [rotating, setRotating] = React.useState(!reducedMotion);
  const [foreground, setForeground] = React.useState(AppState.currentState !== "background" && AppState.currentState !== "inactive");
  const [editor, setEditor] = React.useState<"open" | "closing" | null>(null);

  React.useEffect(() => {
    const subscription = AppState.addEventListener("change", state => setForeground(state === "active"));
    return () => subscription.remove();
  }, []);

  if (!vehicle) return <View style={[styles.empty, { borderColor: colours.line, backgroundColor: colours.panel }]}>
    <Icon name="motorbike" size={44} color={colours.accent} />
    <Text style={[garageType.title, { color: colours.text }]}>Your garage is empty</Text>
    <Text style={[garageType.body, { color: colours.muted }]}>Add a bike to open the 3D view.</Text>
  </View>;

  function changeBike(offset: number) {
    const next = vehicles[(index + offset + vehicles.length) % vehicles.length];
    setPreview(next.id);
  }

  return <>
    <ScrollView style={styles.scroller} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
      <View style={styles.selection}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous bike" disabled={vehicles.length < 2 || !!opening}
          onPress={() => changeBike(-1)} style={[styles.arrow, { borderColor: colours.line }, vehicles.length < 2 && styles.disabled]}>
          <Icon name="chevron-left" size={28} color={colours.text} />
        </Pressable>
        <View style={styles.name}>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[garageType.title, { color: colours.text }]}>
            {vehicle.name}
          </Text>
          <Text style={[garageType.label, { color: colours.muted }]}>
            {formatOdometer(currentOdometer(vehicle, data?.logs ?? []))} km{vehicles.length > 1 ? ` · ${index + 1} of ${vehicles.length}` : ""}
          </Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Next bike" disabled={vehicles.length < 2 || !!opening}
          onPress={() => changeBike(1)} style={[styles.arrow, { borderColor: colours.line }, vehicles.length < 2 && styles.disabled]}>
          <Icon name="chevron-right" size={28} color={colours.text} />
        </Pressable>
      </View>
      <SpinStage key={vehicle.id} spin={vehicle.spin} playing={rotating && focused && foreground && !editor && !opening} />
      <View style={styles.actions}>
        <Button textColor={colours.accent} icon={rotating ? "pause" : "play"} onPress={() => setRotating(value => !value)}>
          {rotating ? "Pause" : "Rotate"}
        </Button>
        <Button textColor={colours.accent} icon="image-multiple-outline" disabled={!!opening} onPress={() => setEditor("open")}>
          360° photos
        </Button>
        <Button mode="contained" buttonColor={colours.accent} textColor={colours.onAccent}
          disabled={!!opening} loading={opening === vehicle.id} onPress={() => onOpen(vehicle.id)}>Open log</Button>
      </View>
    </ScrollView>
    {editor ? <SpinEditor vehicle={vehicle} visible={editor === "open"} onDismiss={() => setEditor("closing")}
      onHidden={() => setEditor(null)} /> : null}
  </>;
}

function SpinEditor({ vehicle, visible, onDismiss, onHidden }: {
  vehicle: Vehicle;
  visible: boolean;
  onDismiss: () => void;
  onHidden: () => void;
}) {
  const colours = useGaragePalette();
  const { setSpin } = useGarage();
  const [busy, setBusy] = React.useState(false);
  const [progress, setProgress] = React.useState("");
  const [error, setError] = React.useState("");
  const pending = React.useRef(false);

  async function update(remove: boolean) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    setError("");
    setProgress("");
    try {
      if (remove) {
        await setSpin(vehicle.id, null);
      } else {
        const images = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"], allowsMultipleSelection: true, orderedSelection: true, selectionLimit: maxSpinFrames,
        });
        if (images.canceled) return;
        if (images.assets.length < minSpinFrames || images.assets.length > maxSpinFrames) {
          setError(`Choose between ${minSpinFrames} and ${maxSpinFrames} photos.`);
          return;
        }
        const total = images.assets.length;
        setProgress(`Importing 0 of ${total}`);
        await setSpin(vehicle.id, images.assets, copied => setProgress(`Importing ${copied} of ${total}`));
      }
      onDismiss();
    } catch {
      setError(remove ? "Couldn’t remove the 360° photos." : "Couldn’t import this set. Try fewer photos or a different set.");
    } finally {
      pending.current = false;
      setBusy(false);
      setProgress("");
    }
  }

  return <AnimatedPaperModal visible={visible} onDismiss={onDismiss} onHidden={onHidden} presentation="sheet"
    dismissable={!busy} contentContainerStyle={[styles.sheet, { backgroundColor: colours.panel }]}>
    <View style={styles.form}>
      <Text accessibilityRole="header" style={[garageType.title, { color: colours.text }]}>360° photos</Text>
      <Text style={[garageType.body, { color: colours.muted }]}>
        Choose {minSpinFrames}–{maxSpinFrames} consecutive angles around {vehicle.name}. Photos are ordered by filename when each has a unique name. If filenames are missing or repeated, Kage uses the order from the picker.
      </Text>
      {vehicle.spin ? <Text style={[garageType.label, { color: colours.text }]}>{vehicle.spin.frameCount} photos saved offline</Text> : null}
      {progress ? <View style={styles.selection}>
        <ActivityIndicator color={colours.accent} />
        <Text accessibilityLiveRegion="polite" style={[garageType.label, { color: colours.muted }]}>{progress}</Text>
      </View> : null}
      {error ? <Text accessibilityRole="alert" style={[garageType.body, { color: colours.text }]}>{error}</Text> : null}
      <View style={styles.actions}>
        {vehicle.spin ? <Button textColor={colours.muted} disabled={busy} onPress={() => Alert.alert(
          "Remove 360° photos?", "This bike will use the generic model. Your original photos stay in your photo library.",
          [{ text: "Cancel", style: "cancel" }, { text: "Remove", style: "destructive", onPress: () => update(true) }],
        )}>Remove</Button> : null}
        <Button textColor={colours.muted} disabled={busy} onPress={onDismiss}>Cancel</Button>
        <Button mode="contained" buttonColor={colours.accent} textColor={colours.onAccent}
          disabled={busy} onPress={() => update(false)}>{vehicle.spin ? "Replace photos" : "Choose photos"}</Button>
      </View>
    </View>
  </AnimatedPaperModal>;
}

const styles = StyleSheet.create({
  scroller: { flex: 1, alignSelf: "center", width: "100%", maxWidth: 1100 },
  body: { flexGrow: 1, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 16, gap: 12 },
  selection: { flexDirection: "row", alignItems: "center", gap: 10 },
  arrow: { width: 48, height: 48, borderWidth: 1, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  name: { flex: 1, alignItems: "center", gap: 3 },
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "center", gap: 8 },
  disabled: { opacity: 0.45 },
  empty: { marginHorizontal: 20, padding: 20, borderWidth: 1, borderRadius: 8, alignItems: "flex-start", gap: 8 },
  sheet: { borderTopLeftRadius: 14, borderTopRightRadius: 14, overflow: "hidden" },
  form: { padding: 22, gap: 12 },
});

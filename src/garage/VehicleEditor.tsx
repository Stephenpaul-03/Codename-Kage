import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Button, IconButton, TextInput, useTheme } from "react-native-paper";
import * as ImagePicker from "expo-image-picker";
import { SheetModal } from "@/components/modal/SheetModal";
import { useGaragePalette, garageType } from "./appearance";
import { useGarage } from "./GarageProvider";
import type { Vehicle } from "./model";
import { vehiclePhotoUri } from "./photos";
import { VehiclePhoto } from "./VehiclePhoto";

export function VehicleEditor({ vehicle, visible, onDismiss, onHidden, onSaved }: {
  vehicle?: Vehicle;
  visible: boolean;
  onDismiss: () => void;
  onHidden: () => void;
  onSaved: (vehicle: Vehicle) => void;
}) {
  const { save } = useGarage();
  const colors = useGaragePalette();
  const theme = useTheme();
  const [photoActions, setPhotoActions] = React.useState(false);
  const [name, setName] = React.useState(vehicle?.name ?? "");
  const [model, setModel] = React.useState(vehicle?.model ?? "");
  const [year, setYear] = React.useState(vehicle?.year?.toString() ?? "");
  const [registration, setRegistration] = React.useState(vehicle?.registration ?? "");
  const [odometer, setOdometer] = React.useState(vehicle?.startingOdometer.toString() ?? "");
  const [photo, setPhoto] = React.useState<string | null>();
  const [error, setError] = React.useState("");
  const [busy, setBusy] = React.useState<"photo" | "save" | null>(null);
  const inFlight = React.useRef(false);
  const preview = photo === undefined ? vehiclePhotoUri(vehicle?.photoName ?? null) : photo;
  const outlineColor = colors.line;
  const inputTheme = { colors: { primary: colors.accent, onSurface: colors.text, onSurfaceVariant: colors.muted, background: theme.colors.background } };

  async function choosePhoto() {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy("photo");
    setError("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });
      if (!result.canceled) setPhoto(result.assets[0].uri);
    } catch {
      setError("Couldn’t open your photos. Try again.");
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
  }

  async function submit() {
    if (inFlight.current) return;
    const yearValue = year.trim();
    const reading = odometer.trim().replace(",", ".");
    if (!name.trim()) return setError("Enter a bike name.");
    if (yearValue && !/^[1-9]\d{3}$/.test(yearValue)) return setError("Enter a four-digit model year.");
    if (reading && !/^\d+(\.\d{1,2})?$/.test(reading)) return setError("Enter a valid odometer reading in kilometres.");
    inFlight.current = true;
    setBusy("save");
    setError("");
    let saved: Vehicle;
    try {
      saved = await save({
        name: name.trim(), model: model.trim(), year: yearValue ? Number(yearValue) : null,
        registration: registration.trim(), startingOdometer: reading ? Number(reading) : 0,
      }, vehicle?.id, photo);
    } catch {
      setError("Couldn’t save this bike. Your changes are still here.");
      return;
    } finally {
      inFlight.current = false;
      setBusy(null);
    }
    onSaved(saved);
  }

  return <>
    <SheetModal visible={visible} title={vehicle ? "Edit bike" : "Add bike"} onDismiss={onDismiss} onHidden={onHidden}
      dismissable={!busy} keyboardAware fullScreen={!vehicle}>
      <VehiclePhoto uri={preview} label="Bike photo preview"
        placeholderAction={<Button mode="contained" buttonColor={colors.accent} textColor={colors.onAccent}
          icon="image-outline" disabled={!!busy} loading={busy === "photo"} onPress={choosePhoto}>Choose photo</Button>}
        imageAction={<IconButton mode="contained" icon="pencil-outline" accessibilityLabel="Edit bike photo"
          style={styles.photoEdit} containerColor={colors.accent} iconColor={colors.onAccent}
          disabled={!!busy} loading={busy === "photo"} onPress={() => setPhotoActions(true)} />} />
      <TextInput label="Bike name" value={name} onChangeText={setName} mode="outlined" outlineColor={outlineColor}
        theme={inputTheme} editable={!busy} maxLength={80} />
      <TextInput label="Model" value={model} onChangeText={setModel} mode="outlined" outlineColor={outlineColor}
        theme={inputTheme} editable={!busy} maxLength={80} />
      <TextInput label="Model year" value={year} onChangeText={setYear} mode="outlined" outlineColor={outlineColor}
        theme={inputTheme} editable={!busy} inputMode="numeric" maxLength={4} />
      <TextInput label="Registration" value={registration} onChangeText={setRegistration} mode="outlined" outlineColor={outlineColor}
        theme={inputTheme} editable={!busy} autoCapitalize="characters" maxLength={30} />
      <TextInput label="Starting odometer (km)" value={odometer} onChangeText={setOdometer} mode="outlined" outlineColor={outlineColor}
        theme={inputTheme} editable={!busy} inputMode="decimal" maxLength={12} />
      {error ? <Text accessibilityRole="alert" style={[garageType.body, { color: colors.text }]}>{error}</Text> : null}
      <View style={styles.actions}>
        <Button mode="contained" buttonColor={colors.accent} textColor={colors.onAccent} disabled={!!busy}
          loading={busy === "save"} onPress={submit}>Save bike</Button>
        <Button mode="outlined" textColor={colors.muted} disabled={!!busy} onPress={onDismiss}>Cancel</Button>
      </View>
    </SheetModal>
    <SheetModal visible={photoActions} title="Bike photo" zIndex={2200} onDismiss={() => setPhotoActions(false)}>
      <Button mode="contained" buttonColor={colors.accent} textColor={colors.onAccent} onPress={() => {
        setPhotoActions(false);
        void choosePhoto();
      }}>Choose new photo</Button>
      <Button mode="outlined" onPress={() => { setPhoto(null); setPhotoActions(false); }}>Remove photo</Button>
    </SheetModal>
  </>;
}

const styles = StyleSheet.create({
  photoEdit: { position: "absolute", right: 8, bottom: 8 },
  actions: { gap: 10 },
});

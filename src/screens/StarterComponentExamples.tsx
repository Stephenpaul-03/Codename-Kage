import React from "react";
import { StyleSheet, View } from "react-native";
import { Button, useTheme } from "react-native-paper";
import { AdaptiveDataList, type DataColumn } from "@/components/AdaptiveDataList";
import { DesignText as Text } from "@/components/DesignText";
import { OverflowMenu } from "@/components/OverflowMenu";
import { SearchablePicker } from "@/components/SearchablePicker";
import { SlidingPillToggle } from "@/components/SlidingPillToggle";
import { InlineError, LoadingSkeleton, OfflineBanner } from "@/components/feedback/ContentFeedback";
import { UndoSnackbar, type SnackbarPosition } from "@/components/feedback/UndoSnackbar";

const formats = ["Articles", "Audio", "Bookmarks", "Documents", "Images", "Notes", "Podcasts", "Recipes", "Videos"]
  .map(label => ({ key: label.toLowerCase(), label }));

export function PickerAndMenuExample() {
  const [picker, setPicker] = React.useState<"single" | "multiple" | null>(null);
  const [format, setFormat] = React.useState<string | null>(null);
  const [formatsSelected, setFormatsSelected] = React.useState<string[]>([]);
  const closePicker = () => setPicker(null);

  return (
    <>
      <View style={styles.actions}>
        <Button icon="format-list-bulleted" mode="outlined" onPress={() => setPicker("single")}>Single select</Button>
        <Button icon="checkbox-multiple-outline" mode="outlined" onPress={() => setPicker("multiple")}>Multi-select</Button>
      </View>
      <View style={styles.actions}>
        <View style={styles.choiceSummary}>
          <Text accessibilityLiveRegion="polite">Single choice: {formats.find(option => option.key === format)?.label ?? "None"}</Text>
          <Text accessibilityLiveRegion="polite">Multiple choices: {formats.filter(option => formatsSelected.includes(option.key)).map(option => option.label).join(", ") || "None"}</Text>
        </View>
        <OverflowMenu label="Picker actions" actions={[
          { key: "default", label: "Choose Notes", icon: "note-outline", onPress: () => setFormat("notes") },
          { key: "clear", label: "Clear choices", icon: "close-circle-outline", onPress: () => { setFormat(null); setFormatsSelected([]); } },
        ]} />
      </View>
      <SearchablePicker visible={picker === "single"} title="Choose a format" options={formats} searchPlaceholder="Search formats"
        value={format} onChange={setFormat} onDismiss={closePicker} />
      <SearchablePicker multiple visible={picker === "multiple"} title="Choose formats" options={formats} searchPlaceholder="Search formats"
        value={formatsSelected} onChange={setFormatsSelected} onDismiss={closePicker} />
    </>
  );
}

type Collection = { key: string; name: string; type: string; items: number };

const collections: Collection[] = [
  { key: "reading", name: "Read later", type: "Articles", items: 12 },
  { key: "recipes", name: "Saved recipes", type: "Recipes", items: 4 },
  { key: "weekend", name: "Weekend plans", type: "Notes", items: 7 },
];
const collectionColumns = [
  { key: "name", label: "Name", value: row => row.name },
  { key: "type", label: "Format", value: row => row.type },
  { key: "items", label: "Items", value: row => row.items, numeric: true },
] satisfies [DataColumn<Collection>, ...DataColumn<Collection>[]];

export function DataListExample() {
  const [rows, setRows] = React.useState(collections);
  const [selected, setSelected] = React.useState<string[]>([]);
  const archive = (keys: readonly string[]) => {
    const removed = new Set(keys);
    setRows(current => current.filter(row => !removed.has(row.key)));
    setSelected(current => current.filter(key => !removed.has(key)));
  };

  return (
    <>
      <View style={styles.actions}>
        <Text style={styles.grow} accessibilityLiveRegion="polite">{selected.length} selected</Text>
        {rows.length < collections.length ? <Button onPress={() => { setRows(collections); setSelected([]); }}>Reset list</Button> : null}
        <Button icon="archive-outline" disabled={selected.length === 0} onPress={() => archive(selected)}>Archive selected</Button>
      </View>
      <AdaptiveDataList rows={rows} columns={collectionColumns} getKey={row => row.key} selection={{ keys: selected, onChange: setSelected }}
        emptyMessage="All sample collections are archived."
        rowActions={row => [{ key: "archive", label: "Archive", icon: "archive-outline", onPress: () => archive([row.key]) }]} />
    </>
  );
}

export function LoadingAndRecoveryExample() {
  const { colors } = useTheme();
  const [state, setState] = React.useState<"loading" | "offline" | "error" | "retrying" | "ready">("loading");
  React.useEffect(() => {
    if (state !== "retrying") return;
    const timer = setTimeout(() => setState("ready"), 850);
    return () => clearTimeout(timer);
  }, [state]);

  return (
    <>
      <View style={styles.actions}>
        <Button mode={state === "loading" ? "contained-tonal" : "outlined"} onPress={() => setState("loading")}>Loading</Button>
        <Button mode={state === "offline" ? "contained-tonal" : "outlined"} onPress={() => setState("offline")}>Offline</Button>
        <Button mode={state === "error" ? "contained-tonal" : "outlined"} onPress={() => setState("error")}>Error</Button>
      </View>
      {state === "loading" || state === "retrying" ? <LoadingSkeleton label={state === "retrying" ? "Retrying" : "Loading collections"} /> : null}
      {state === "offline" ? <OfflineBanner visible onRetry={() => setState("retrying")} /> : null}
      {state === "error" ? <InlineError title="Couldn’t load collections" message="Try again to reload the list." onRetry={() => setState("retrying")} /> : null}
      {state === "ready" ? <Text accessibilityLiveRegion="polite" style={{ color: colors.onSurfaceVariant }}>Collections loaded.</Text> : null}
    </>
  );
}

export function UndoSnackbarExample() {
  const { colors } = useTheme();
  const [archived, setArchived] = React.useState(false);
  const [visible, setVisible] = React.useState(false);
  const [position, setPosition] = React.useState<SnackbarPosition>("bottom");

  return (
    <>
      <SlidingPillToggle value={position} onChange={setPosition} options={[
        { key: "top", label: "Top", icon: "arrow-up", color: colors.primary },
        { key: "bottom", label: "Bottom", icon: "arrow-down", color: colors.primary },
      ]} />
      <Text accessibilityLiveRegion="polite">Sample collection is {archived ? "archived" : "active"}.</Text>
      <View style={styles.actions}>
        <Button icon="archive-outline" mode="outlined" disabled={archived} onPress={() => { setArchived(true); setVisible(true); }}>Archive sample</Button>
        {archived && !visible ? <Button onPress={() => setArchived(false)}>Reset example</Button> : null}
      </View>
      <UndoSnackbar position={position} visible={visible} message="Sample collection archived"
        onUndo={() => setArchived(false)} onDismiss={() => setVisible(false)} />
    </>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8 },
  choiceSummary: { flex: 1, gap: 8 },
  grow: { flex: 1, minWidth: 85 },
});

import React from "react";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Keyboard, Pressable, StyleSheet, Text, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { InlineDatePicker } from "@/components/datepicker/DatePickerModal";
import { useTabletLayout } from "@/hooks/use-tablet-layout";
import { garageType, useGaragePalette } from "./appearance";
import { formatLogDate, todayLogDate } from "./logs/entries";

export function GarageDateField({ label, value, onChange, disabled }: {
  label: string;
  value: string | null;
  onChange: (date: string) => void;
  disabled: boolean;
}) {
  const colors = useGaragePalette();
  const { width } = useWindowDimensions();
  const { bottom } = useSafeAreaInsets();
  const tablet = useTabletLayout();
  const [open, setOpen] = React.useState(false);
  const [calendar, setCalendar] = React.useState(() => {
    const [year, month] = (value ?? todayLogDate()).split("-").map(Number);
    return { year, month: month - 1 };
  });
  const display = value ? formatLogDate(value) : label;

  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={value ? `${label}, ${display}` : label}
      disabled={disabled} style={[styles.row, { borderColor: colors.line }]} onPress={() => {
        Keyboard.dismiss();
        const [year, month] = (value ?? todayLogDate()).split("-").map(Number);
        setCalendar({ year, month: month - 1 });
        setOpen(true);
      }}>
      <MaterialCommunityIcons name="calendar-outline" color={colors.muted} size={21} />
      <Text style={[garageType.label, styles.value, { color: colors.text }]}>{display}</Text>
      <MaterialCommunityIcons name="chevron-down" color={colors.muted} size={20} />
    </Pressable>
    <InlineDatePicker visible={open} onDismiss={() => setOpen(false)} date={value ?? ""} onDateChange={onChange}
      isMobileLayout={!tablet} width={width} bottom={bottom} calendarMonth={calendar.month} calendarYear={calendar.year}
      onMonthChange={month => setCalendar(current => ({ ...current, month }))}
      onYearChange={year => setCalendar(current => ({ ...current, year }))} showSummaryCard />
  </>;
}

const styles = StyleSheet.create({
  row: { minHeight: 48, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", gap: 10 },
  value: { flex: 1 },
});

import type { LogEntry, LogType, Vehicle } from "../model";

export type LogInput = Omit<LogEntry, "id" | "vehicleId" | "typeId">;
export type LogDraft = {
  date: string;
  odometer: string;
  cost: string;
  title: string;
  notes: string;
  litres: string;
  fullTank: boolean;
};

const other: LogType = { id: "other", name: "Other", icon: "other", color: "#69717C", fuel: false };
const dayFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const monthFormat = new Intl.DateTimeFormat("en-IN", { month: "long", year: "numeric", timeZone: "UTC" });

export const formatLogDate = (date: string) => dayFormat.format(new Date(date));
export const formatLogMonth = (month: string) => monthFormat.format(new Date(`${month}-01`));

export function todayLogDate(now = new Date()) {
  const year = String(now.getFullYear()).padStart(4, "0");
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isLogDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function typeForLog(types: readonly LogType[], id: string) {
  return types.find(type => type.id === id) ?? other;
}

export function earlierOdometer(vehicle: Vehicle, logs: readonly LogEntry[], date: string, id?: string) {
  return logs.reduce((highest, entry) => (
    entry.vehicleId === vehicle.id && entry.id !== id && entry.date <= date && entry.odometer !== null
      ? Math.max(highest, entry.odometer)
      : highest
  ), vehicle.startingOdometer);
}

export class OdometerWarning extends Error {
  constructor(readonly previous: number) {
    super("This odometer is lower than a previous reading.");
  }
}

export function validateLog(input: LogInput, fuel: boolean): string | null {
  if (!isLogDate(input.date)) return "Choose a valid date.";
  if (input.odometer !== null && (!Number.isFinite(input.odometer) || input.odometer < 0)) {
    return "Enter a valid odometer reading in kilometres.";
  }
  if (input.cost !== null && (!Number.isFinite(input.cost) || input.cost < 0)) {
    return "Enter a valid cost.";
  }
  if (fuel && input.odometer === null) return "Enter the odometer reading for this fill-up.";
  if (fuel && (!input.fuel || !Number.isFinite(input.fuel.litres) || input.fuel.litres <= 0)) {
    return "Enter the litres added to the tank.";
  }
  return null;
}

function parseDecimal(value: string) {
  const trimmed = value.trim().replace(",", ".");
  if (!trimmed) return null;
  return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(trimmed) ? Number(trimmed) : NaN;
}

export function logInput(draft: LogDraft, fuel: boolean): LogInput {
  return {
    date: draft.date,
    odometer: parseDecimal(draft.odometer),
    cost: parseDecimal(draft.cost),
    title: fuel ? "" : draft.title.trim(),
    notes: draft.notes.trim(),
    fuel: fuel ? { litres: parseDecimal(draft.litres) ?? NaN, fullTank: draft.fullTank } : null,
  };
}

export function timelineSections(
  entries: readonly LogEntry[], types: readonly LogType[], category: string | null, search: string,
) {
  const query = search.trim().toLocaleLowerCase();
  const sorted = entries.filter(entry => {
    if (category !== null && entry.typeId !== category) return false;
    const type = typeForLog(types, entry.typeId);
    return [entry.title, entry.notes, type.name].some(value => value.toLocaleLowerCase().includes(query));
  }).sort((a, b) => b.date.localeCompare(a.date) || (b.odometer ?? -1) - (a.odometer ?? -1));

  const sections = new Map<string, LogEntry[]>();
  for (const entry of sorted) {
    const month = entry.date.slice(0, 7);
    const rows = sections.get(month);
    if (rows) rows.push(entry);
    else sections.set(month, [entry]);
  }
  return [...sections].map(([month, data]) => ({ key: month, title: formatLogMonth(month), data }));
}

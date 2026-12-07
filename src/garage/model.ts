import type { SpinSequence } from "./spin/model";

export type Vehicle = {
  id: string;
  name: string;
  model: string;
  year: number | null;
  registration: string;
  startingOdometer: number;
  photoName: string | null;
  spin?: SpinSequence | null;
};

export type VehicleInput = Omit<Vehicle, "id" | "photoName" | "spin">;

export type LogEntry = {
  id: string;
  vehicleId: string;
  typeId: string;
  date: string;
  odometer: number | null;
  cost: number | null;
  title: string;
  notes: string;
  fuel: { litres: number; fullTank: boolean } | null;
};

export type VehicleDocument = {
  id: string;
  vehicleId: string;
  name: string;
  expiry: string | null;
};

export type LogType = {
  id: string;
  name: string;
  icon: LogIcon;
  color: string;
  fuel: boolean;
};

export const logIcons = {
  fuel: "gas-station-outline",
  service: "wrench-outline",
  repair: "tools",
  expense: "cash",
  insurance: "file-document-outline",
  note: "note-text-outline",
  milestone: "flag-checkered",
  other: "format-list-bulleted",
} as const;

type LogIcon = keyof typeof logIcons;

export const defaultLogTypes: readonly LogType[] = [
  { id: "fuel", name: "Fuel", icon: "fuel", color: "#C47B17", fuel: true },
  { id: "service", name: "Service", icon: "service", color: "#298878", fuel: false },
  { id: "repair", name: "Repair", icon: "repair", color: "#BE543A", fuel: false },
  { id: "expense", name: "Expense", icon: "expense", color: "#875BB4", fuel: false },
  { id: "insurance", name: "Insurance / PUC", icon: "insurance", color: "#426FAE", fuel: false },
  { id: "note", name: "Note", icon: "note", color: "#69717C", fuel: false },
  { id: "milestone", name: "Milestone", icon: "milestone", color: "#9B771A", fuel: false },
];

export function currentOdometer(vehicle: Vehicle, logs: readonly LogEntry[]) {
  return logs.reduce((reading, log) => (
    log.vehicleId === vehicle.id && log.odometer !== null
      ? Math.max(reading, log.odometer)
      : reading
  ), vehicle.startingOdometer);
}

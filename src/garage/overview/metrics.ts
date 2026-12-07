import { currentOdometer, type LogEntry, type Vehicle, type VehicleDocument } from "../model";
import { todayLogDate } from "../logs/entries";

export function fuelMileage(logs: readonly LogEntry[]) {
  const fills = logs.flatMap(log => log.fuel && log.fuel.litres > 0 && log.odometer !== null
    ? [{ id: log.id, date: log.date, odometer: log.odometer, ...log.fuel }] : []);
  fills.sort((a, b) => a.odometer - b.odometer || a.date.localeCompare(b.date));

  const readings = new Map<string, number>();
  let lastFullOdometer: number | null = null;
  let litres = 0;
  for (const fill of fills) {
    if (lastFullOdometer !== null) litres += fill.litres;
    if (!fill.fullTank) continue;
    if (lastFullOdometer !== null && fill.odometer > lastFullOdometer) {
      readings.set(fill.id, (fill.odometer - lastFullOdometer) / litres);
    }
    lastFullOdometer = fill.odometer;
    litres = 0;
  }
  return readings;
}

export function vehicleInsights(vehicle: Vehicle, logs: readonly LogEntry[], today = todayLogDate()) {
  const entries = logs.filter(log => log.vehicleId === vehicle.id);
  const odometer = currentOdometer(vehicle, entries);
  const distance = odometer - vehicle.startingOdometer;
  const mileageById = fuelMileage(entries);
  const mileages = [...mileageById.values()];
  const month = today.slice(0, 7);
  let totalSpent = 0;
  let monthSpent = 0;
  for (const log of entries) {
    totalSpent += log.cost ?? 0;
    if (log.date.startsWith(month)) monthSpent += log.cost ?? 0;
  }
  return {
    odometer, distance, mileageById,
    totalSpent,
    monthSpent,
    costPerKm: distance > 0 ? totalSpent / distance : null,
    averageMileage: mileages.length ? mileages.reduce((sum, reading) => sum + reading, 0) / mileages.length : null,
    lastMileage: mileages.at(-1) ?? null,
  };
}

export function expiryDays(expiry: string, today = todayLogDate()) {
  return Math.round((Date.parse(expiry) - Date.parse(today)) / 86_400_000);
}

export function documentsByExpiry(documents: readonly VehicleDocument[]) {
  return [...documents].sort((a, b) => {
    if (a.expiry === b.expiry) return a.name.localeCompare(b.name);
    if (a.expiry === null) return 1;
    if (b.expiry === null) return -1;
    return a.expiry.localeCompare(b.expiry);
  });
}

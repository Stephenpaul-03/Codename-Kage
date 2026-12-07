import { defaultLogTypes, logIcons, type LogEntry, type LogType, type Vehicle, type VehicleDocument, type VehicleInput } from "./model";
import { earlierOdometer, isLogDate, OdometerWarning, validateLog, type LogInput } from "./logs/entries";
import { defaultCurrencySymbol, isCurrencySymbol } from "./preferences";
import { isSpinSequence, orderSpinSources, validateSpinSources, type GarageView, type SpinSequence, type SpinSource } from "./spin/model";

export const garageStorageKey = "kage.garage";

export type GarageData = {
  version: 1;
  vehicles: Vehicle[];
  selectedVehicleId: string | null;
  garageView: GarageView;
  currencySymbol: string;
  logs: LogEntry[];
  documents: VehicleDocument[];
  logTypes: LogType[];
};

type Storage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
};

type Photos = {
  copy(uri: string, vehicleId: string): string;
  remove(name: string): void;
};

type Spins = {
  copy(sources: readonly SpinSource[], progress?: (copied: number) => void): Promise<SpinSequence>;
  remove(spin: SpinSequence): void;
};

function isVehicle(value: unknown): value is Vehicle {
  if (!value || typeof value !== "object") return false;
  const vehicle = value as Vehicle;
  return typeof vehicle.id === "string" && typeof vehicle.name === "string"
    && typeof vehicle.model === "string" && typeof vehicle.registration === "string"
    && (vehicle.year === null || Number.isSafeInteger(vehicle.year))
    && Number.isFinite(vehicle.startingOdometer) && vehicle.startingOdometer >= 0
    && (vehicle.photoName === null || /^[a-z0-9-]+\.[a-z0-9]+$/i.test(vehicle.photoName));
}

function nextId(rows: readonly { id: string }[]) {
  const timestamp = Date.now().toString(36);
  let id = timestamp;
  for (let suffix = 1; rows.some(row => row.id === id); suffix++) id = `${timestamp}-${suffix}`;
  return id;
}

export function createGarageRepository(storage: Storage, photos: Photos, spins?: Spins) {
  let tail = Promise.resolve();

  function enqueue<T>(operation: () => Promise<T>) {
    const result = tail.then(operation);
    tail = result.then(() => {}, () => {});
    return result;
  }

  async function read(): Promise<GarageData> {
    const value = await storage.getItem(garageStorageKey);
    if (value === null) return {
      version: 1, vehicles: [], selectedVehicleId: null, garageView: "2d", currencySymbol: defaultCurrencySymbol,
      logs: [], documents: [], logTypes: [...defaultLogTypes],
    };

    const data = JSON.parse(value) as GarageData | null;
    if (!data || data.version !== 1 || !Array.isArray(data.vehicles) || !data.vehicles.every(isVehicle)
      || !Array.isArray(data.logs) || !Array.isArray(data.documents) || !Array.isArray(data.logTypes)) {
      throw new Error("Unsupported garage data.");
    }
    return {
      ...data,
      garageView: data.garageView === "3d" ? "3d" : "2d",
      vehicles: data.vehicles.map(vehicle => vehicle.spin != null && !isSpinSequence(vehicle.spin)
        ? { ...vehicle, spin: null } : vehicle),
      currencySymbol: typeof data.currencySymbol === "string" && isCurrencySymbol(data.currencySymbol)
        ? data.currencySymbol.trim() : defaultCurrencySymbol,
      selectedVehicleId: data.vehicles.some(vehicle => vehicle.id === data.selectedVehicleId)
        ? data.selectedVehicleId : null,
    };
  }

  async function write(data: GarageData) {
    await storage.setItem(garageStorageKey, JSON.stringify(data));
    return data;
  }

  function removePhoto(name: string | null) {
    if (!name) return;
    try { photos.remove(name); } catch {
      // Storage has already committed. A leftover file is safe to ignore.
    }
  }

  function removeSpin(spin: SpinSequence | null | undefined) {
    if (!spin) return;
    try { spins?.remove(spin); } catch {
      // Once the data is saved, an unreferenced folder can be left behind safely.
    }
  }

  return {
    load: () => enqueue(read),
    save: (input: VehicleInput, existingId: string | undefined, photoUri: string | null | undefined) => enqueue(async () => {
      const data = await read();
      const existing = data.vehicles.find(vehicle => vehicle.id === existingId);
      if (existingId && !existing) throw new Error("This bike is no longer in the Garage.");
      if (!input.name.trim() || !Number.isFinite(input.startingOdometer) || input.startingOdometer < 0
        || (input.year !== null && (!Number.isSafeInteger(input.year) || input.year < 1 || input.year > 9999))) {
        throw new Error("Check the name, model year and starting odometer.");
      }

      const id = existing?.id ?? nextId(data.vehicles);
      const newPhoto = photoUri ? photos.copy(photoUri, id) : null;
      const photoName = photoUri === undefined ? existing?.photoName ?? null : newPhoto;
      const vehicle: Vehicle = { ...existing, ...input, id, photoName };
      let updated: GarageData;
      try {
        updated = await write({
          ...data,
          vehicles: existing ? data.vehicles.map(row => row.id === id ? vehicle : row) : [...data.vehicles, vehicle],
          selectedVehicleId: existing ? data.selectedVehicleId : id,
        });
      } catch (error) {
        removePhoto(newPhoto);
        throw error;
      }
      if (existing && existing.photoName !== photoName) removePhoto(existing.photoName);
      return { data: updated, vehicle };
    }),
    saveLog: (vehicleId: string, typeId: string, input: LogInput, id?: string, acknowledgedReading?: number) => enqueue(async () => {
      const data = await read();
      const vehicle = data.vehicles.find(row => row.id === vehicleId);
      if (!vehicle) throw new Error("This bike is no longer in the Garage.");
      const existing = id ? data.logs.find(log => log.id === id && log.vehicleId === vehicleId) : undefined;
      if (id && !existing) throw new Error("This log no longer exists.");
      const category = data.logTypes.find(type => type.id === typeId);
      if (!existing && !category) throw new Error("This log type is no longer available.");
      const fuel = existing ? existing.fuel !== null : category?.fuel === true;
      const error = validateLog(input, fuel);
      if (error) throw new Error(error);

      const previous = earlierOdometer(vehicle, data.logs, input.date, id);
      if (input.odometer !== null && input.odometer < previous && acknowledgedReading !== previous) {
        throw new OdometerWarning(previous);
      }
      const entry: LogEntry = {
        ...input,
        id: existing?.id ?? nextId(data.logs),
        vehicleId,
        typeId: existing?.typeId ?? typeId,
        fuel: fuel ? input.fuel : null,
      };
      return write({
        ...data,
        logs: existing ? data.logs.map(log => log.id === entry.id ? entry : log) : [...data.logs, entry],
      });
    }),
    removeLog: (vehicleId: string, id: string) => enqueue(async () => {
      const data = await read();
      const logs = data.logs.filter(log => log.id !== id || log.vehicleId !== vehicleId);
      return logs.length === data.logs.length ? data : write({ ...data, logs });
    }),
    saveDocument: (vehicleId: string, name: string, expiry: string | null, id?: string) => enqueue(async () => {
      const data = await read();
      if (!data.vehicles.some(vehicle => vehicle.id === vehicleId)) throw new Error("This bike is no longer in the Garage.");
      if (!name.trim() || (expiry !== null && !isLogDate(expiry))) throw new Error("Check the document name and expiry date.");
      const existing = id ? data.documents.find(doc => doc.id === id && doc.vehicleId === vehicleId) : undefined;
      if (id && !existing) throw new Error("This document no longer exists.");
      const document = { id: existing?.id ?? nextId(data.documents), vehicleId, name: name.trim(), expiry };
      return write({
        ...data,
        documents: existing ? data.documents.map(doc => doc.id === document.id ? document : doc) : [...data.documents, document],
      });
    }),
    removeDocument: (vehicleId: string, id: string) => enqueue(async () => {
      const data = await read();
      const documents = data.documents.filter(doc => doc.id !== id || doc.vehicleId !== vehicleId);
      return documents.length === data.documents.length ? data : write({ ...data, documents });
    }),
    setCurrencySymbol: (symbol: string) => enqueue(async () => {
      if (!isCurrencySymbol(symbol)) throw new Error("Enter a currency symbol or code up to eight characters.");
      const data = await read();
      return data.currencySymbol === symbol.trim() ? data : write({ ...data, currencySymbol: symbol.trim() });
    }),
    saveLogType: (input: Omit<LogType, "id">, id?: string) => enqueue(async () => {
      const data = await read();
      const name = input.name.trim();
      if (!name || name.length > 40 || !Object.hasOwn(logIcons, input.icon) || !/^#[a-f0-9]{6}$/i.test(input.color)) {
        throw new Error("Check the log type’s name, icon and colour.");
      }
      const existing = id ? data.logTypes.find(type => type.id === id) : undefined;
      if (id && !existing) throw new Error("This log type is no longer available.");
      const usedIds = [...data.logTypes, ...data.logs.map(log => ({ id: log.typeId }))];
      const type: LogType = { ...input, name, id: existing?.id ?? nextId(usedIds) };
      return write({
        ...data,
        logTypes: existing ? data.logTypes.map(row => row.id === type.id ? type : row) : [...data.logTypes, type],
      });
    }),
    retireLogType: (id: string) => enqueue(async () => {
      const data = await read();
      const logTypes = data.logTypes.filter(type => type.id !== id);
      if (logTypes.length === data.logTypes.length) return data;
      if (!logTypes.length) throw new Error("Keep at least one log type so you can add entries.");
      return write({ ...data, logTypes });
    }),
    setGarageView: (view: GarageView) => enqueue(async () => {
      const data = await read();
      return data.garageView === view ? data : write({ ...data, garageView: view });
    }),
    setSpin: (vehicleId: string, sources: readonly SpinSource[] | null, progress?: (copied: number) => void) => enqueue(async () => {
      const data = await read();
      const vehicle = data.vehicles.find(row => row.id === vehicleId);
      if (!vehicle || !spins) throw new Error("This bike’s 360° view is unavailable.");
      if (!sources && !vehicle.spin) return data;
      if (sources) validateSpinSources(sources);
      const spin = sources ? await spins.copy(orderSpinSources(sources), progress) : null;
      let updated: GarageData;
      try {
        updated = await write({ ...data, vehicles: data.vehicles.map(row => row.id === vehicleId ? { ...row, spin } : row) });
      } catch (error) {
        removeSpin(spin);
        throw error;
      }
      removeSpin(vehicle.spin);
      return updated;
    }),
    select: (id: string) => enqueue(async () => {
      const data = await read();
      if (!data.vehicles.some(vehicle => vehicle.id === id)) throw new Error("This bike is no longer in the Garage.");
      return data.selectedVehicleId === id ? data : write({ ...data, selectedVehicleId: id });
    }),
    remove: (id: string) => enqueue(async () => {
      const data = await read();
      const vehicle = data.vehicles.find(row => row.id === id);
      if (!vehicle) return data;
      const updated = await write({
        ...data,
        vehicles: data.vehicles.filter(row => row.id !== id),
        logs: data.logs.filter(log => log.vehicleId !== id),
        documents: data.documents.filter(doc => doc.vehicleId !== id),
        selectedVehicleId: data.selectedVehicleId === id ? null : data.selectedVehicleId,
      });
      removePhoto(vehicle.photoName);
      removeSpin(vehicle.spin);
      return updated;
    }),
  };
}

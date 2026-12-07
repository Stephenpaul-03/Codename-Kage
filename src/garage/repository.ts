import { defaultLogTypes, type LogEntry, type LogType, type Vehicle, type VehicleDocument, type VehicleInput } from "./model";

export const garageStorageKey = "kage.garage";

export type GarageData = {
  version: 1;
  vehicles: Vehicle[];
  selectedVehicleId: string | null;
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

function isVehicle(value: unknown): value is Vehicle {
  if (!value || typeof value !== "object") return false;
  const vehicle = value as Vehicle;
  return typeof vehicle.id === "string" && typeof vehicle.name === "string"
    && typeof vehicle.model === "string" && typeof vehicle.registration === "string"
    && (vehicle.year === null || Number.isSafeInteger(vehicle.year))
    && Number.isFinite(vehicle.startingOdometer) && vehicle.startingOdometer >= 0
    && (vehicle.photoName === null || /^[a-z0-9-]+\.[a-z0-9]+$/i.test(vehicle.photoName));
}

export function createGarageRepository(storage: Storage, photos: Photos) {
  let tail = Promise.resolve();

  function enqueue<T>(operation: () => Promise<T>) {
    const result = tail.then(operation);
    tail = result.then(() => {}, () => {});
    return result;
  }

  async function read(): Promise<GarageData> {
    const value = await storage.getItem(garageStorageKey);
    if (value === null) return {
      version: 1, vehicles: [], selectedVehicleId: null,
      logs: [], documents: [], logTypes: [...defaultLogTypes],
    };

    const data = JSON.parse(value) as GarageData | null;
    if (!data || data.version !== 1 || !Array.isArray(data.vehicles) || !data.vehicles.every(isVehicle)
      || !Array.isArray(data.logs) || !Array.isArray(data.documents) || !Array.isArray(data.logTypes)) {
      throw new Error("Unsupported garage data.");
    }
    return {
      ...data,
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

      const timestamp = Date.now().toString(36);
      let id = existing?.id ?? timestamp;
      for (let suffix = 1; !existing && data.vehicles.some(vehicle => vehicle.id === id); suffix++) {
        id = `${timestamp}-${suffix}`;
      }
      const newPhoto = photoUri ? photos.copy(photoUri, id) : null;
      const photoName = photoUri === undefined ? existing?.photoName ?? null : newPhoto;
      const vehicle: Vehicle = { ...input, id, photoName };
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
      return updated;
    }),
  };
}

import AsyncStorage from "@react-native-async-storage/async-storage";
import React from "react";
import type { VehicleInput } from "./model";
import { garageSpins } from "./spin/media";
import { garagePhotos } from "./photos";
import { createGarageRepository, type GarageData } from "./repository";

const repository = createGarageRepository(AsyncStorage, garagePhotos, garageSpins);

function useGarageState() {
  const [data, setData] = React.useState<GarageData | null>(null);
  const [loadFailed, setLoadFailed] = React.useState(false);
  const load = React.useCallback(async () => {
    setLoadFailed(false);
    try { setData(await repository.load()); }
    catch { setLoadFailed(true); }
  }, []);

  React.useEffect(() => { void load(); }, [load]);
  return {
    data, loadFailed, load,
    async save(input: VehicleInput, existingId: string | undefined, photoUri: string | null | undefined) {
      const result = await repository.save(input, existingId, photoUri);
      setData(result.data);
      return result.vehicle;
    },
    async saveLog(...args: Parameters<typeof repository.saveLog>) { setData(await repository.saveLog(...args)); },
    async removeLog(vehicleId: string, id: string) { setData(await repository.removeLog(vehicleId, id)); },
    async saveDocument(...args: Parameters<typeof repository.saveDocument>) { setData(await repository.saveDocument(...args)); },
    async removeDocument(...args: Parameters<typeof repository.removeDocument>) { setData(await repository.removeDocument(...args)); },
    async setCurrencySymbol(symbol: string) { setData(await repository.setCurrencySymbol(symbol)); },
    async saveLogType(...args: Parameters<typeof repository.saveLogType>) { setData(await repository.saveLogType(...args)); },
    async retireLogType(id: string) { setData(await repository.retireLogType(id)); },
    async setGarageView(...args: Parameters<typeof repository.setGarageView>) { setData(await repository.setGarageView(...args)); },
    async setSpin(...args: Parameters<typeof repository.setSpin>) { setData(await repository.setSpin(...args)); },
    async select(id: string) { setData(await repository.select(id)); },
    async remove(id: string) { setData(await repository.remove(id)); },
  };
}

const GarageContext = React.createContext<ReturnType<typeof useGarageState> | null>(null);

export function GarageProvider({ children }: React.PropsWithChildren) {
  const state = useGarageState();
  return <GarageContext.Provider value={state}>{children}</GarageContext.Provider>;
}

export function useGarage() {
  const state = React.useContext(GarageContext);
  if (!state) throw new Error("GarageProvider is missing.");
  return state;
}

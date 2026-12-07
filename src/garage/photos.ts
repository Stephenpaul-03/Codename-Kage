import { Directory, File, Paths } from "expo-file-system";

function directory() {
  return new Directory(Paths.document, "garage-photos");
}

export function vehiclePhotoUri(name: string | null) {
  return name ? new File(directory(), name).uri : null;
}

export const garagePhotos = {
  copy(uri: string, vehicleId: string) {
    const folder = directory();
    folder.create({ idempotent: true, intermediates: true });
    const source = new File(uri);
    const extension = /^\.[a-z0-9]{1,8}$/i.test(source.extension) ? source.extension : ".img";
    const prefix = `${vehicleId}-${Date.now().toString(36)}`;
    let copy = new File(folder, prefix + extension);
    for (let suffix = 1; copy.exists; suffix++) {
      copy = new File(folder, `${prefix}-${suffix}${extension}`);
    }
    try {
      source.copy(copy);
    } catch (error) {
      try { if (copy.exists) copy.delete(); } catch {}
      throw error;
    }
    return copy.name;
  },
  remove(name: string) {
    const file = new File(directory(), name);
    if (file.exists) file.delete();
  },
};

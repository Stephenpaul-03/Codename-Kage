export const minSpinFrames = 6;
export const maxSpinFrames = 120;

export type SpinSource = { uri: string; width: number; height: number; fileName?: string | null };
export type SpinSequence = { id: string; frameCount: number };
export type GarageView = "2d" | "3d";

export const frameRate = 12;

const byFileName = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

export function orderSpinSources(sources: readonly SpinSource[]) {
  const names = sources.map(source => source.fileName?.trim().toLowerCase());
  const uniqueNames = new Set(names);
  return names.every(Boolean) && uniqueNames.size === sources.length
    ? [...sources].sort((a, b) => byFileName.compare(a.fileName!, b.fileName!))
    : [...sources];
}

export function validateSpinSources(sources: readonly SpinSource[]) {
  if (sources.length < minSpinFrames || sources.length > maxSpinFrames) {
    throw new Error(`Choose between ${minSpinFrames} and ${maxSpinFrames} photos.`);
  }
  if (new Set(sources.map(source => source.uri)).size !== sources.length
    || sources.some(source => !/^(file|content):\/\//.test(source.uri)
      || !Number.isFinite(source.width) || !Number.isFinite(source.height) || Math.min(source.width, source.height) <= 0)) {
    throw new Error("Choose different photos saved on this device.");
  }
}

export function isSpinSequence(value: unknown): value is SpinSequence {
  if (!value || typeof value !== "object") return false;
  const spin = value as SpinSequence;
  return typeof spin.id === "string" && /^[a-z\d-]+$/.test(spin.id)
    && Number.isInteger(spin.frameCount) && spin.frameCount >= minSpinFrames && spin.frameCount <= maxSpinFrames;
}

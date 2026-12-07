import { Directory, File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import type { SpinSequence, SpinSource } from "./model";

const maxEdge = 960;
const maxAlbumBytes = 64 * 1024 * 1024;

function root() {
  return new Directory(Paths.document, "garage-spins");
}

function frameFile(folder: Directory, index: number) {
  return new File(folder, `${String(index).padStart(3, "0")}.webp`);
}

export function spinFrameUris(spin: SpinSequence) {
  const folder = new Directory(root(), spin.id);
  return Array.from({ length: spin.frameCount }, (_, index) => frameFile(folder, index).uri);
}

async function saveFrame(source: SpinSource, target: File) {
  const context = ImageManipulator.manipulate(source.uri);
  try {
    if (Math.max(source.width, source.height) > maxEdge) {
      context.resize(source.width >= source.height ? { width: maxEdge } : { height: maxEdge });
    }
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({ format: SaveFormat.WEBP, compress: 0.82 });
      const temporary = new File(result.uri);
      try {
        temporary.copy(target);
        return target.size;
      } finally {
        try { if (temporary.exists) temporary.delete(); } catch {}
      }
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}

export const garageSpins = {
  async copy(sources: readonly SpinSource[], progress?: (copied: number) => void): Promise<SpinSequence> {
    const directory = root();
    directory.create({ idempotent: true, intermediates: true });
    const prefix = Date.now().toString(36);
    let folder = new Directory(directory, prefix);
    for (let suffix = 1; folder.exists; suffix++) folder = new Directory(directory, `${prefix}-${suffix}`);

    folder.create();
    try {
      let bytes = 0;
      for (const [index, source] of sources.entries()) {
        bytes += await saveFrame(source, frameFile(folder, index));
        if (bytes > maxAlbumBytes) throw new Error("This 360° set is too large. Try fewer photos.");
        progress?.(index + 1);
      }
      return { id: folder.name, frameCount: sources.length };
    } catch (error) {
      try { folder.delete(); } catch {}
      throw error;
    }
  },
  remove(spin: SpinSequence) {
    const folder = new Directory(root(), spin.id);
    if (folder.exists) folder.delete();
  },
};

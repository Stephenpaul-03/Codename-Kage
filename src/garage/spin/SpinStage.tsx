import React from "react";
import { MaterialCommunityIcons as Icon } from "@expo/vector-icons";
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
import { Image } from "expo-image";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { garageType } from "../appearance";
import { spinFrameUris } from "./media";
import { frameRate, type SpinSequence } from "./model";
import { createMotorcycleRenderer } from "./motorcycleGL";

function ImportedSpin({ spin, playing, onError }: { spin: SpinSequence; playing: boolean; onError: () => void }) {
  const frames = React.useMemo(() => spinFrameUris(spin), [spin]);
  const [index, setIndex] = React.useState(0);
  const [loaded, setLoaded] = React.useState(-1);
  const next = (index + 1) % frames.length;
  React.useEffect(() => {
    if (!playing || loaded !== next) return;
    const timer = setTimeout(() => setIndex(next), 1000 / frameRate);
    return () => clearTimeout(timer);
  }, [loaded, next, playing]);

  // Keep one visible frame while the next local image decodes behind it.
  return <View style={StyleSheet.absoluteFill} accessibilityLabel="Imported 360° bike photos">
    {[index, next].map(frame => (
      <Image key={frame} source={{ uri: frames[frame] }} contentFit="contain" transition={0} cachePolicy="disk"
        style={[StyleSheet.absoluteFill, { zIndex: frame === index ? 1 : 0, opacity: frame === index ? 1 : 0 }]}
        onLoad={frame === next ? () => setLoaded(frame) : undefined} onError={onError} />
    ))}
  </View>;
}

function GenericBike({ playing }: { playing: boolean }) {
  const draw = React.useRef<ReturnType<typeof createMotorcycleRenderer> | null>(null);
  const angle = React.useRef(0.4);
  const [ready, setReady] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const { width, height } = useWindowDimensions();

  const bind = React.useCallback((gl: ExpoWebGLRenderingContext) => {
    try {
      draw.current = createMotorcycleRenderer(gl);
      draw.current(angle.current);
      setReady(true);
      setFailed(false);
    } catch {
      draw.current = null;
      setFailed(true);
    }
  }, []);

  React.useEffect(() => {
    if (!ready || failed) return;
    let request: number | null = null;
    let previous: number | undefined;
    let lastDraw = -Infinity;
    function render(time: number) {
      if (playing && previous !== undefined) {
        angle.current = (angle.current + Math.min(80, time - previous) * 0.00062) % (Math.PI * 2);
      }
      previous = time;
      if (time - lastDraw >= 30) {
        try {
          draw.current?.(angle.current);
          lastDraw = time;
        } catch {
          setFailed(true);
          return;
        }
      }
      if (playing) request = requestAnimationFrame(render);
    }
    request = requestAnimationFrame(render);
    return () => { if (request !== null) cancelAnimationFrame(request); };
  }, [playing, ready, failed, width, height]);

  return failed ? <View style={[StyleSheet.absoluteFill, styles.placeholder]}>
    <Icon name="motorbike" size={92} color="#D9C9B5" />
    <Text style={[garageType.body, styles.caption]}>3D preview unavailable on this device</Text>
  </View> : <GLView style={StyleSheet.absoluteFill} msaaSamples={4} onContextCreate={bind}
    accessibilityLabel="Generic 3D motorcycle" />;
}

export function SpinStage({ spin, playing }: { spin?: SpinSequence | null; playing: boolean }) {
  const [brokenSpinId, setBrokenSpinId] = React.useState<string | null>(null);
  const hasFrames = spin && spin.id !== brokenSpinId;
  return <View style={styles.stage}>
    {hasFrames ? <ImportedSpin key={spin.id} spin={spin} playing={playing} onError={() => setBrokenSpinId(spin.id)} />
      : <GenericBike playing={playing} />}
    {!hasFrames ? <Text pointerEvents="none" style={[garageType.label, styles.badge]}>
      {spin ? "360° photos unavailable · Generic model" : "Generic model"}
    </Text> : null}
  </View>;
}

const styles = StyleSheet.create({
  stage: { flex: 1, minHeight: 175, backgroundColor: "#181A1D", borderRadius: 10, overflow: "hidden" },
  placeholder: { alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 16 },
  caption: { color: "#F7F3E9", textAlign: "center" },
  badge: { position: "absolute", bottom: 12, left: 12, color: "#F7F3E9", backgroundColor: "#181A1D", borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4 },
});

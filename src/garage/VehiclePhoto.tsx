import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useGaragePalette } from "./appearance";

export function VehiclePhoto({ uri, label }: { uri: string | null; label: string }) {
  const colors = useGaragePalette();
  const [failedUri, setFailedUri] = React.useState<string | null>(null);
  return <View style={[styles.frame, { backgroundColor: colors.recessed }]}>
    {uri && uri !== failedUri
      ? <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover"
          accessibilityLabel={label} onError={() => setFailedUri(uri)} />
      : <MaterialCommunityIcons name="motorbike" size={62} color={colors.muted} accessible={false} />}
  </View>;
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 2, overflow: "hidden", alignItems: "center", justifyContent: "center" },
});

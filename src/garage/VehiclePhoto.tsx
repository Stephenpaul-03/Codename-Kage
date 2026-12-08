import React from "react";
import { Image, StyleSheet, View } from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useGaragePalette } from "./appearance";

export function VehiclePhoto({ uri, label, placeholderAction, imageAction }: {
  uri: string | null;
  label: string;
  placeholderAction?: React.ReactNode;
  imageAction?: React.ReactNode;
}) {
  const colors = useGaragePalette();
  const [failedUri, setFailedUri] = React.useState<string | null>(null);
  const showImage = uri !== null && uri !== failedUri;
  return <View style={[styles.frame, { backgroundColor: colors.recessed }]}>
    {showImage
      ? <><Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover"
          accessibilityLabel={label} onError={() => setFailedUri(uri)} />{imageAction}</>
      : <><MaterialCommunityIcons name="motorbike" size={62} color={colors.muted} accessible={false} />{placeholderAction}</>}
  </View>;
}

const styles = StyleSheet.create({
  frame: { aspectRatio: 2, overflow: "hidden", alignItems: "center", justifyContent: "center", gap: 8 },
});

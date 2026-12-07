import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useTheme } from "react-native-paper";
import { useMotionEnabled } from "@/components/animations/Motion";
import { LogPreferencesScreen } from "@/src/garage/LogPreferencesScreen";
import { GarageScreen } from "@/src/garage/GarageScreen";
import { VehicleDetailsScreen } from "@/src/garage/VehicleDetailsScreen";
import { VehicleTimelineScreen } from "@/src/garage/logs/VehicleTimelineScreen";
import { SettingsScreen } from "@/src/settings/SettingsScreen";
import type { RootParamList } from "./types";
import { ComponentDemoScreen } from "@/src/screens/ComponentDemoScreen";
const Stack = createNativeStackNavigator<RootParamList>();
export function AppNavigator() {
  const theme = useTheme();
  const motion = useMotionEnabled();
  return <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: theme.colors.background }, animation: motion ? "slide_from_right" : "none" }}>
    <Stack.Screen name="Garage" component={GarageScreen} />
    <Stack.Screen name="Vehicle" component={VehicleTimelineScreen} options={{ gestureEnabled: false }} />
    <Stack.Screen name="VehicleDetails" component={VehicleDetailsScreen} />
    <Stack.Screen name="ComponentDemo" component={ComponentDemoScreen} />
    <Stack.Screen name="Settings" component={SettingsScreen} />
    <Stack.Screen name="LogPreferences" component={LogPreferencesScreen} />
  </Stack.Navigator>;
}

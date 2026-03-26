import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { VaultProvider } from "../src/lib/VaultContext";

export default function RootLayout() {
  return (
    <VaultProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#f8fafc" },
          headerTintColor: "#1e293b",
          headerTitleStyle: { fontWeight: "bold" },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: "#f8fafc" },
        }}
      >
        <Stack.Screen name="index" options={{ title: "語彙ボールト" }} />
        <Stack.Screen name="word/[id]" options={{ title: "" }} />
        <Stack.Screen name="review" options={{ title: "Review", headerBackTitle: "Home" }} />
      </Stack>
    </VaultProvider>
  );
}

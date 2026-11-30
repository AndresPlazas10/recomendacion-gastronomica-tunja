import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";

import { colores } from "@/ui/tema";

export default function LayoutPrincipal() {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{
        contentStyle: { backgroundColor: colores.fondo },
        headerStyle: { backgroundColor: colores.fondo },
        headerTintColor: colores.tinta,
        headerShadowVisible: false,
      }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="restaurantes/[id]" options={{ title: "Restaurante" }} />
        <Stack.Screen name="auth/registro" options={{ title: "Registro" }} />
        <Stack.Screen name="auth/confirmacion" options={{ headerShown: false }} />
      </Stack>
    </>
  );
}

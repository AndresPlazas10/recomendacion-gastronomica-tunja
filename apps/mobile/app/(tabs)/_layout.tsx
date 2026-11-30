import Ionicons from "@expo/vector-icons/Ionicons";
import { Tabs } from "expo-router";

import { colores, espacio } from "@/ui/tema";

export default function NavegacionPrincipal() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colores.verde,
      tabBarInactiveTintColor: colores.texto,
      tabBarStyle: { backgroundColor: colores.superficie, borderTopColor: colores.borde },
      tabBarLabelStyle: { fontWeight: "600", fontSize: 11, paddingBottom: espacio.xs },
      tabBarHideOnKeyboard: true,
    }}>
      <Tabs.Screen name="index" options={{
        title: "Inicio",
        tabBarAccessibilityLabel: "Inicio",
        tabBarIcon: ({ focused, size }) =>
          <Ionicons name={focused ? "home" : "home-outline"} color={focused ? colores.verde : colores.texto} size={size} />,
      }} />
      <Tabs.Screen name="explorar" options={{
        title: "Explorar",
        tabBarAccessibilityLabel: "Explorar",
        tabBarIcon: ({ focused, size }) =>
          <Ionicons name="search-outline" color={focused ? colores.verde : colores.texto} size={size} />,
      }} />
      <Tabs.Screen name="para-ti" options={{
        title: "Para ti",
        tabBarAccessibilityLabel: "Para ti",
        tabBarIcon: ({ focused, size }) =>
          <Ionicons name={focused ? "sparkles" : "sparkles-outline"} color={focused ? colores.verde : colores.texto} size={size} />,
      }} />
      <Tabs.Screen name="perfil" options={{
        title: "Perfil",
        tabBarAccessibilityLabel: "Perfil",
        tabBarIcon: ({ focused, size }) =>
          <Ionicons name={focused ? "person" : "person-outline"} color={focused ? colores.verde : colores.texto} size={size} />,
      }} />
    </Tabs>
  );
}

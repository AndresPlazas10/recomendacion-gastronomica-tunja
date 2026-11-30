import { Link } from "expo-router";
import { StyleSheet, Text, View } from "react-native";

export default function ConfirmacionCorreo() {
  return (
    <View style={styles.pantalla}>
      <Text accessibilityRole="header" style={styles.titulo}>Confirmación de correo</Text>
      <Text style={styles.descripcion}>
        Puedes volver a Inicio. Si tu enlace venció, revisa si tienes un correo de confirmación más reciente.
      </Text>
      <Link href="/" replace style={styles.enlace}>Volver a Inicio</Link>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    justifyContent: "center",
    gap: 16,
    backgroundColor: "#f7f8f5",
    padding: 24,
  },
  titulo: { color: "#1d2b24", fontSize: 30, fontWeight: "700" },
  descripcion: { color: "#5b665f", fontSize: 16, lineHeight: 23 },
  enlace: { color: "#39745b", fontSize: 16, fontWeight: "700", paddingVertical: 12 },
});

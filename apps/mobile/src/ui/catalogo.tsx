import Ionicons from "@expo/vector-icons/Ionicons";
import { Link } from "expo-router";
import type { Href } from "expo-router";
import type { ReactNode } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { imagenRestaurante, moneda } from "@/catalogo/catalogo";
import type { Restaurante } from "@/catalogo/catalogo";
import { colores, espacio, radio, tipo } from "@/ui/tema";

export function Pagina({ children }: { children: ReactNode }) {
  return (
    <SafeAreaView style={styles.pantalla} edges={["top", "left", "right"]}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.pagina}>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Encabezado({ titulo, descripcion }: { titulo: string; descripcion: string }) {
  return (
    <View style={styles.encabezado}>
      <Text accessibilityRole="header" style={styles.titulo}>{titulo}</Text>
      <Text style={styles.descripcion}>{descripcion}</Text>
    </View>
  );
}

export function Accion({ href, children }: { href: Href; children: string }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={children}
        android_ripple={{ color: colores.verdeClaro, foreground: true }} style={styles.accion}>
        <Text style={styles.textoAccion}>{children}</Text>
        <Ionicons name="arrow-forward" color={colores.blanco} size={18} />
      </Pressable>
    </Link>
  );
}

export function Boton({ children, disabled = false, onPress }: {
  children: string; disabled?: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={[styles.boton, disabled && styles.botonDeshabilitado]}>
      <Text style={styles.textoAccion}>{children}</Text>
    </Pressable>
  );
}

export function TarjetaRestaurante({ restaurante }: { restaurante: Restaurante }) {
  const imagen = imagenRestaurante(restaurante);
  const precios = restaurante.platos.flatMap((plato) => plato.precio === null ? [] : [plato.precio]);
  const lugar = [restaurante.categorias?.nombre, restaurante.direccion].filter(Boolean).join(" · ");

  return (
    <Link href={{ pathname: "/restaurantes/[id]", params: { id: restaurante.id } }} asChild>
      <Pressable accessibilityRole="link" accessibilityLabel={`Ver ${restaurante.nombre}`}
        android_ripple={{ color: colores.verdeClaro, foreground: true }} style={styles.tarjeta}>
        {imagen ? (
          <Image source={imagen} style={styles.foto} accessible={false} resizeMode="cover" />
        ) : (
          <View style={[styles.foto, styles.sinFoto]}>
            <Ionicons name="restaurant-outline" size={22} color={colores.verde} accessible={false} />
          </View>
        )}
        <View style={styles.ficha}>
          {lugar ? <Text style={styles.categoria}>{lugar}</Text> : null}
          <Text style={styles.nombre}>{restaurante.nombre}</Text>
          {precios.length > 0 ? (
            <Text style={styles.descripcion}>Platos desde {moneda.format(Math.min(...precios))}</Text>
          ) : null}
        </View>
        <Ionicons name="chevron-forward" size={18} color={colores.verde} />
      </Pressable>
    </Link>
  );
}

export function EstadoCatalogo({
  cargando, reintentar, mensaje,
}: {
  cargando: boolean; reintentar: () => void; mensaje?: string;
}) {
  return (
    <View style={styles.estado}>
      {cargando ? <ActivityIndicator color={colores.verde} /> : null}
      <Text accessibilityLiveRegion="polite" style={estilos.texto}>
        {mensaje ?? (cargando ? "Cargando catálogo…" : "No se pudo consultar el catálogo.")}
      </Text>
      {cargando ? null : (
        <Pressable accessibilityRole="button" onPress={reintentar} style={styles.reintentar}>
          <Text style={styles.categoria}>Reintentar</Text>
        </Pressable>
      )}
    </View>
  );
}

export const estilos = StyleSheet.create({
  tituloSeccion: { color: colores.tinta, fontFamily: tipo.editorial, fontSize: tipo.seccion, fontWeight: "700" },
  texto: { color: colores.texto, fontSize: tipo.cuerpo, lineHeight: 22 },
  nota: { color: colores.texto, fontSize: tipo.detalle, lineHeight: 19 },
  bloque: { gap: espacio.md },
  etiqueta: { color: colores.tinta, fontSize: tipo.cuerpo, fontWeight: "600" },
  entrada: {
    minHeight: 48, paddingHorizontal: espacio.md, paddingVertical: espacio.sm,
    backgroundColor: colores.superficie, color: colores.tinta, borderColor: colores.borde,
    borderWidth: 1, borderRadius: radio.lg, fontSize: tipo.cuerpo,
  },
});

const styles = StyleSheet.create({
  boton: {
    minHeight: 48, borderRadius: radio.circular, backgroundColor: colores.verde,
    alignItems: "center", justifyContent: "center", paddingHorizontal: espacio.lg,
  },
  botonDeshabilitado: { opacity: 0.52 },
  pantalla: { flex: 1, backgroundColor: colores.fondo },
  pagina: { flexGrow: 1, gap: espacio.xl, paddingHorizontal: espacio.xl, paddingTop: espacio.lg, paddingBottom: espacio.xxl },
  encabezado: { gap: espacio.xs },
  titulo: { color: colores.tinta, fontFamily: tipo.editorial, fontSize: tipo.titulo, fontWeight: "700" },
  descripcion: { color: colores.texto, fontSize: tipo.detalle, lineHeight: 19 },
  accion: {
    alignSelf: "flex-start", alignItems: "center", flexDirection: "row", gap: espacio.md,
    minHeight: 48, borderRadius: radio.circular, paddingHorizontal: espacio.lg,
    backgroundColor: colores.verde, overflow: "hidden",
  },
  textoAccion: { color: colores.blanco, fontSize: tipo.cuerpo, fontWeight: "700" },
  tarjeta: {
    flexDirection: "row", alignItems: "center", gap: espacio.md, padding: espacio.sm,
    paddingRight: espacio.md, borderWidth: 1, borderColor: colores.borde,
    borderRadius: radio.lg, backgroundColor: colores.superficie, overflow: "hidden",
  },
  foto: { width: 76, height: 76, borderRadius: radio.md, backgroundColor: colores.verdeClaro },
  sinFoto: { alignItems: "center", justifyContent: "center" },
  estado: { alignItems: "center", gap: espacio.sm, padding: espacio.xl },
  reintentar: { minHeight: 44, paddingHorizontal: espacio.lg, justifyContent: "center" },
  ficha: { flex: 1, gap: espacio.xs, paddingVertical: espacio.xs },
  categoria: { color: colores.verde, fontSize: 12, fontWeight: "600" },
  nombre: { color: colores.tinta, fontSize: 17, fontWeight: "700" },
});

import Ionicons from "@expo/vector-icons/Ionicons";
import { useLocalSearchParams } from "expo-router";
import { Image, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { dias, esEjemplo, imagenRestaurante, moneda } from "@/catalogo/catalogo";
import type { Restaurante } from "@/catalogo/catalogo";
import { useConsultaCatalogo } from "@/catalogo/consulta";
import { Accion, Encabezado, EstadoCatalogo, estilos } from "@/ui/catalogo";
import { colores, espacio, radio } from "@/ui/tema";

export default function DetalleRestaurante() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { bottom } = useSafeAreaInsets();
  const { estado, reintentar } = useConsultaCatalogo<Restaurante>(`/v1/restaurantes/${encodeURIComponent(id)}`);
  const restaurante = estado.tipo === "listo" ? estado.datos : null;
  const imagen = restaurante ? imagenRestaurante(restaurante) : undefined;
  const noEncontrado = estado.tipo === "error" && (estado.codigo === 404 || estado.codigo === 422);

  return (
    <ScrollView contentContainerStyle={[styles.pagina, { paddingBottom: bottom + espacio.xl }]}>
      {noEncontrado ? (
        <>
          <Encabezado titulo="Restaurante no encontrado" descripcion="Este restaurante no está disponible en el catálogo." />
          <Accion href="/explorar">Volver a Explorar</Accion>
        </>
      ) : restaurante ? (
        <>
          {imagen ? <Image source={imagen} style={styles.foto} resizeMode="cover" accessible={false} /> : null}
          <Encabezado titulo={restaurante.nombre}
            descripcion={[restaurante.categorias?.nombre, restaurante.direccion].filter(Boolean).join(" · ")} />
          {restaurante.descripcion ? <Text style={estilos.texto}>{restaurante.descripcion}</Text> : null}
          <View style={styles.horario}>
            <View style={styles.tituloHorario}>
              <Ionicons name="time-outline" size={21} color={colores.verde} />
              <Text accessibilityRole="header" style={styles.nombrePlato}>Horarios</Text>
            </View>
            {restaurante.horarios.length === 0 ? <Text style={estilos.nota}>Horarios sin publicar.</Text> : null}
            {restaurante.horarios.map((item) => (
              <Text key={item.id} style={estilos.nota}>
                {dias[item.dia_semana]} · {item.cerrado ? "Cerrado" :
                  item.abre && item.cierra ? `${item.abre.slice(0, 5)} a ${item.cierra.slice(0, 5)}` : "Por confirmar"}
              </Text>
            ))}
          </View>
          <View style={estilos.bloque}>
            <Text accessibilityRole="header" style={estilos.tituloSeccion}>Menú</Text>
            {restaurante.platos.length === 0 ? <Text style={estilos.nota}>Menú sin publicar.</Text> : null}
            {restaurante.platos.map((plato) => (
              <View key={plato.id} style={styles.plato}>
                <View style={styles.datosPlato}>
                  <Text style={styles.nombrePlato}>{plato.nombre}</Text>
                  {plato.descripcion ? <Text style={estilos.nota}>{plato.descripcion}</Text> : null}
                </View>
                {plato.precio !== null ? <Text style={styles.precio}>{moneda.format(plato.precio)}</Text> : null}
              </View>
            ))}
          </View>
          {esEjemplo(restaurante) ? <Text style={estilos.nota}>Restaurante, menú y precios de ejemplo.</Text> : null}
        </>
      ) : <EstadoCatalogo cargando={estado.tipo === "cargando"} reintentar={reintentar} />}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  pagina: { paddingHorizontal: espacio.xl, paddingTop: espacio.sm, gap: espacio.lg },
  foto: { width: "100%", height: 205, borderRadius: radio.xl, backgroundColor: colores.verdeClaro },
  horario: {
    gap: espacio.xs, backgroundColor: colores.verdeClaro,
    borderRadius: radio.md, padding: espacio.md,
  },
  tituloHorario: { flexDirection: "row", alignItems: "center", gap: espacio.sm },
  plato: {
    flexDirection: "row", alignItems: "flex-start", gap: espacio.md, padding: espacio.md,
    borderRadius: radio.md, backgroundColor: colores.superficie, borderWidth: 1, borderColor: colores.borde,
  },
  datosPlato: { flex: 1, gap: espacio.xs },
  nombrePlato: { fontSize: 16, color: colores.tinta, fontWeight: "700" },
  precio: { color: colores.verde, fontSize: 15, fontWeight: "700" },
});

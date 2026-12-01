import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef } from "react";
import type { ComponentRef } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { esEjemplo } from "@/catalogo/catalogo";
import type { Categoria, Restaurante } from "@/catalogo/catalogo";
import { rutaRestaurantes, useConsultaCatalogo } from "@/catalogo/consulta";
import { Encabezado, EstadoCatalogo, Pagina, TarjetaRestaurante, estilos } from "@/ui/catalogo";
import { OpcionFiltro, OpcionesFiltro, OpcionesPresupuesto, topesPorPlato } from "@/ui/filtros";
import { colores, espacio, radio, tipo } from "@/ui/tema";

export default function Explorar() {
  const router = useRouter();
  const { q, categoria, presupuesto, buscar } = useLocalSearchParams<{
    q?: string; categoria?: string; presupuesto?: string; buscar?: string;
  }>();
  const entrada = useRef<ComponentRef<typeof TextInput>>(null);
  const consulta = q ?? "";
  const filtro = categoria ?? "";
  const tope = topesPorPlato.find((valor) => String(valor) === presupuesto);
  const { estado, reintentar } = useConsultaCatalogo<Restaurante[]>(
    rutaRestaurantes(consulta, filtro, tope), 250,
  );
  const consultaCategorias = useConsultaCatalogo<Categoria[]>("/v1/categorias");
  const categorias = consultaCategorias.estado.tipo === "listo" ? consultaCategorias.estado.datos : [];
  const resultados = estado.tipo === "listo" ? estado.datos : [];

  useFocusEffect(useCallback(() => {
    if (buscar !== "si") return;
    const frame = requestAnimationFrame(() => {
      entrada.current?.focus();
      router.setParams({ buscar: "" });
    });
    return () => cancelAnimationFrame(frame);
  }, [buscar, router]));

  return (
    <Pagina>
      <Encabezado titulo="Explorar" descripcion="Busca por nombre, categoría o presupuesto." />

      <View style={estilos.bloque}>
        <View style={styles.buscador}>
          <Ionicons name="search-outline" size={22} color={colores.verde} />
          <TextInput ref={entrada} accessibilityLabel="Buscar restaurantes y platos" autoCorrect={false}
            placeholder="Restaurante o plato" placeholderTextColor={colores.texto} returnKeyType="search"
            maxLength={100} value={consulta} onChangeText={(texto) => router.setParams({ q: texto })} style={styles.entrada} />
          {consulta.length > 0 && (
            <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda"
              onPress={() => router.setParams({ q: "" })} style={styles.borrar}>
              <Ionicons name="close" size={21} color={colores.verde} />
            </Pressable>
          )}
        </View>

        {categorias.length > 0 ? (
          <OpcionesFiltro>
            {[{ slug: "", nombre: "Todas" }, ...categorias].map((item) => (
              <OpcionFiltro key={item.slug} etiqueta={item.nombre} seleccionada={filtro === item.slug}
                onPress={() => router.setParams({ categoria: item.slug })} />
            ))}
          </OpcionesFiltro>
        ) : null}

        <OpcionesPresupuesto tope={tope}
          onChange={(valor) => router.setParams({ presupuesto: valor === undefined ? "" : String(valor) })} />
      </View>

      {estado.tipo !== "listo" ? (
        <EstadoCatalogo cargando={estado.tipo === "cargando"} reintentar={() => {
          reintentar();
          consultaCategorias.reintentar();
        }} />
      ) : (
        <View style={estilos.bloque}>
          <Text accessibilityRole="header" style={estilos.tituloSeccion}>
            {resultados.length === 1 ? "1 restaurante" : `${resultados.length} restaurantes`}
          </Text>
          {resultados.length === 0 ? (
            <View style={styles.vacio}>
              <Text accessibilityLiveRegion="polite" style={estilos.texto}>No encontramos restaurantes para esta búsqueda.</Text>
              <Pressable accessibilityRole="button" style={styles.limpiar}
                onPress={() => router.setParams({ q: "", categoria: "", presupuesto: "" })}>
                <Text style={styles.textoLimpiar}>Limpiar búsqueda y filtros</Text>
              </Pressable>
            </View>
          ) : (
            <>
              {resultados.some(esEjemplo) ? (
                <Text style={estilos.nota}>El catálogo incluye restaurantes de ejemplo.</Text>
              ) : null}
              {resultados.map((restaurante) => <TarjetaRestaurante key={restaurante.id} restaurante={restaurante} />)}
            </>
          )}
        </View>
      )}
    </Pagina>
  );
}

const styles = StyleSheet.create({
  buscador: {
    minHeight: 54, flexDirection: "row", alignItems: "center", gap: espacio.sm, paddingHorizontal: espacio.md,
    borderRadius: radio.lg, borderWidth: 1, borderColor: colores.borde, backgroundColor: colores.superficie,
  },
  entrada: { flex: 1, color: colores.tinta, fontSize: tipo.cuerpo, minHeight: 48, paddingVertical: espacio.sm },
  borrar: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  vacio: { gap: espacio.sm, padding: espacio.lg, borderRadius: radio.lg, backgroundColor: colores.superficie },
  limpiar: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  textoLimpiar: { color: colores.verde, fontWeight: "700" },
});

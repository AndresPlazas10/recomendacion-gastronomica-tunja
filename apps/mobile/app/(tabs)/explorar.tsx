import Ionicons from "@expo/vector-icons/Ionicons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef } from "react";
import type { ComponentRef } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { esEjemplo, moneda } from "@/catalogo/catalogo";
import type { Categoria, Restaurante } from "@/catalogo/catalogo";
import { rutaRestaurantes, useConsultaCatalogo } from "@/catalogo/consulta";
import { Encabezado, EstadoCatalogo, Pagina, TarjetaRestaurante, estilos } from "@/ui/catalogo";
import { colores, espacio, radio, tipo } from "@/ui/tema";

const topes = [10000, 20000, 30000];

export default function Explorar() {
  const router = useRouter();
  const { q, categoria, presupuesto, buscar } = useLocalSearchParams<{
    q?: string; categoria?: string; presupuesto?: string; buscar?: string;
  }>();
  const entrada = useRef<ComponentRef<typeof TextInput>>(null);
  const consulta = q ?? "";
  const filtro = categoria ?? "";
  const tope = topes.find((valor) => String(valor) === presupuesto);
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
          <View style={styles.filtros}>
            {[{ slug: "", nombre: "Todas" }, ...categorias].map((item) => (
              <Pressable key={item.slug} accessibilityRole="button" accessibilityState={{ selected: filtro === item.slug }}
                onPress={() => router.setParams({ categoria: item.slug })}
                style={[styles.filtro, filtro === item.slug && styles.seleccionado]}>
                <Text style={[styles.nombreFiltro, filtro === item.slug && styles.textoSeleccionado]}>{item.nombre}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        <View style={styles.grupoPresupuesto}>
          <Text accessibilityRole="header" style={styles.tituloFiltro}>Presupuesto por plato</Text>
          <View style={styles.filtros}>
            {[undefined, ...topes].map((valor) => {
              const etiqueta = valor === undefined ? "Sin tope" : `Hasta ${moneda.format(valor)}`;
              const seleccionado = tope === valor;
              return (
                <Pressable key={valor ?? "sin-tope"} accessibilityRole="button"
                  accessibilityLabel={etiqueta} accessibilityState={{ selected: seleccionado }}
                  onPress={() => router.setParams({ presupuesto: valor === undefined ? "" : String(valor) })}
                  style={[styles.filtro, seleccionado && styles.seleccionado]}>
                  <Text style={[styles.nombreFiltro, seleccionado && styles.textoSeleccionado]}>{etiqueta}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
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
  filtros: { flexDirection: "row", flexWrap: "wrap", gap: espacio.sm },
  grupoPresupuesto: { gap: espacio.sm },
  tituloFiltro: { color: colores.tinta, fontSize: tipo.cuerpo, fontWeight: "600" },
  filtro: {
    minHeight: 44, justifyContent: "center", paddingHorizontal: espacio.md, borderRadius: radio.circular,
    backgroundColor: colores.superficie, borderColor: colores.borde, borderWidth: 1,
  },
  seleccionado: { borderColor: colores.verde, backgroundColor: colores.verde },
  nombreFiltro: { color: colores.tinta, fontSize: tipo.detalle, fontWeight: "600" },
  textoSeleccionado: { color: colores.blanco },
  vacio: { gap: espacio.sm, padding: espacio.lg, borderRadius: radio.lg, backgroundColor: colores.superficie },
  limpiar: { minHeight: 44, justifyContent: "center", alignSelf: "flex-start" },
  textoLimpiar: { color: colores.verde, fontWeight: "700" },
});

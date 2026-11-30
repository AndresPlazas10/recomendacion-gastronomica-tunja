import Ionicons from "@expo/vector-icons/Ionicons";
import { Link } from "expo-router";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";

import { esEjemplo, imagenDestacada, imagenRestaurante } from "@/catalogo/catalogo";
import type { Restaurante } from "@/catalogo/catalogo";
import { rutaRestaurantes, useConsultaCatalogo } from "@/catalogo/consulta";
import { Encabezado, EstadoCatalogo, Pagina, TarjetaRestaurante, estilos } from "@/ui/catalogo";
import { colores, espacio, radio } from "@/ui/tema";

export default function Inicio() {
  const { estado, reintentar } = useConsultaCatalogo<Restaurante[]>(rutaRestaurantes());
  const restaurantes = estado.tipo === "listo" ? estado.datos : [];
  const destacado = restaurantes.find((item) => imagenRestaurante(item)) ?? restaurantes[0];
  const categorias = [...new Map(restaurantes.flatMap(({ categorias: item }) =>
    item ? [[item.slug, item] as const] : [])).values()];

  return (
    <Pagina>
      <View style={styles.cabecera}>
        <View style={styles.ubicacion}>
          <Ionicons name="location-outline" color={colores.verde} size={17} />
          <Text style={styles.ciudad}>Tunja, Boyacá</Text>
        </View>
        <Encabezado titulo="Sabores de Tunja" descripcion="Restaurantes y platos para descubrir en la ciudad." />
      </View>

      <Link href={{ pathname: "/explorar", params: { q: "", categoria: "", presupuesto: "", buscar: "si" } }} asChild>
        <Pressable accessibilityRole="link" accessibilityLabel="Busca un restaurante o plato" style={styles.buscador}>
          <Ionicons name="search-outline" color={colores.verde} size={23} />
          <Text style={estilos.texto}>Busca un restaurante o plato</Text>
        </Pressable>
      </Link>

      {estado.tipo !== "listo" ? (
        <EstadoCatalogo cargando={estado.tipo === "cargando"} reintentar={reintentar} />
      ) : null}

      {destacado ? (
        <Link href={{ pathname: "/restaurantes/[id]", params: { id: destacado.id } }} asChild>
          <Pressable accessibilityRole="link" accessibilityLabel={`Descubrir ${destacado.nombre}`} style={styles.destacado}>
            <View style={styles.contenidoDestacado}>
              <Text style={styles.tituloDestacado}>{destacado.categorias?.nombre ?? "Restaurante destacado"}</Text>
              <Text style={styles.nombreDestacado}>{destacado.nombre}</Text>
              <View style={styles.enlaceDestacado}>
                <Text style={styles.textoDestacado}>Ver restaurante</Text>
                <Ionicons name="arrow-forward" color={colores.crema} size={17} />
              </View>
            </View>
            <View style={styles.marcoFoto}>
              <Image source={imagenRestaurante(destacado) ?? imagenDestacada} style={styles.fotoDestacada}
                accessible={false} resizeMode="cover" />
            </View>
          </Pressable>
        </Link>
      ) : null}

      {categorias.length > 0 ? (
        <View style={estilos.bloque}>
          <Text accessibilityRole="header" style={estilos.tituloSeccion}>Categorías</Text>
          <View style={styles.categorias}>
            {categorias.map((categoria) => (
              <Link key={categoria.slug}
                href={{ pathname: "/explorar", params: { q: "", categoria: categoria.slug, presupuesto: "", buscar: "" } }} asChild>
                <Pressable accessibilityRole="link" accessibilityLabel={categoria.nombre} style={styles.categoria}>
                  <View style={styles.iconoCategoria}>
                    <Ionicons name="restaurant-outline" size={23} color={colores.verde} />
                  </View>
                  <Text style={styles.nombreCategoria}>{categoria.nombre}</Text>
                </Pressable>
              </Link>
            ))}
          </View>
        </View>
      ) : null}

      {estado.tipo === "listo" ? (
        <View style={estilos.bloque}>
          <Text accessibilityRole="header" style={estilos.tituloSeccion}>Restaurantes</Text>
          {restaurantes.length === 0 ? (
            <Text style={estilos.nota}>Todavía no hay restaurantes publicados.</Text>
          ) : null}
          {restaurantes.some(esEjemplo) ? (
            <Text style={estilos.nota}>El catálogo incluye restaurantes de ejemplo e imágenes ilustrativas.</Text>
          ) : null}
          {restaurantes.map((restaurante) => <TarjetaRestaurante key={restaurante.id} restaurante={restaurante} />)}
        </View>
      ) : null}
    </Pagina>
  );
}

const styles = StyleSheet.create({
  cabecera: { gap: espacio.sm },
  ubicacion: { flexDirection: "row", alignItems: "center", gap: espacio.xs },
  ciudad: { color: colores.verde, fontSize: 13, fontWeight: "700" },
  buscador: {
    minHeight: 54, flexDirection: "row", alignItems: "center", gap: espacio.md,
    paddingHorizontal: espacio.lg, borderRadius: radio.lg, borderWidth: 1,
    borderColor: colores.borde, backgroundColor: colores.superficie,
  },
  destacado: { flexDirection: "row", minHeight: 150, borderRadius: radio.xl, overflow: "hidden", backgroundColor: colores.verde },
  contenidoDestacado: { justifyContent: "center", gap: espacio.sm, width: "56%", padding: espacio.lg },
  tituloDestacado: { color: colores.crema, fontSize: 12, fontWeight: "600" },
  nombreDestacado: { color: colores.blanco, fontSize: 23, fontWeight: "700", lineHeight: 28 },
  enlaceDestacado: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", gap: espacio.xs },
  textoDestacado: { color: colores.crema, fontSize: 13, fontWeight: "600" },
  marcoFoto: { position: "absolute", top: 0, right: 0, bottom: 0, width: "44%" },
  fotoDestacada: { width: "100%", height: "100%" },
  categorias: { flexDirection: "row", flexWrap: "wrap", gap: espacio.sm },
  categoria: { alignItems: "center", flexGrow: 1, flexBasis: 72, gap: espacio.sm, paddingVertical: espacio.sm },
  iconoCategoria: { alignItems: "center", justifyContent: "center", width: 48, height: 48, borderRadius: radio.circular, backgroundColor: colores.verdeClaro },
  nombreCategoria: { color: colores.tinta, fontSize: 12, fontWeight: "600", textAlign: "center" },
});

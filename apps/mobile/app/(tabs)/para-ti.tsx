import { useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, TextInput, View } from "react-native";

import { esEjemplo, moneda } from "@/catalogo/catalogo";
import type { Categoria, Restaurante } from "@/catalogo/catalogo";
import { useConsultaCatalogo } from "@/catalogo/consulta";
import { Encabezado, EstadoCatalogo, Pagina, TarjetaRestaurante, estilos } from "@/ui/catalogo";
import { OpcionFiltro, OpcionesFiltro, OpcionesPresupuesto } from "@/ui/filtros";
import { colores, espacio, radio, tipo } from "@/ui/tema";

type Preferencias = { categoria: string; presupuesto?: number; plato?: string };
type Recomendacion = {
  restaurante: Restaurante;
  categoria_elegida: string | null;
  plato_en_presupuesto: { nombre: string; precio: number } | null;
  plato_coincidente: { nombre: string; precio: number | null } | null;
};

export default function ParaTi() {
  const [categoria, setCategoria] = useState("");
  const [presupuesto, setPresupuesto] = useState<number>();
  const [plato, setPlato] = useState("");
  const [solicitud, setSolicitud] = useState<Preferencias | null>(null);
  const categorias = useConsultaCatalogo<Categoria[]>("/v1/categorias");
  const { estado, reintentar } = useConsultaCatalogo<Recomendacion[]>(
    solicitud ? "/v1/recomendaciones" : null, 0, solicitud ? JSON.stringify(solicitud) : undefined,
  );
  const puedeBuscar = Boolean(categoria || plato.trim()) || presupuesto !== undefined;
  const solicitando = estado.tipo === "cargando";
  const mostrarAlternativas = Boolean(solicitud?.plato)
    && estado.tipo === "listo" && estado.datos.length > 0
    && !estado.datos.some((item) => item.plato_coincidente);

  const buscar = () => {
    if (!puedeBuscar || solicitando) return;
    Keyboard.dismiss();
    setSolicitud({ categoria, presupuesto, plato: plato.trim() });
    reintentar();
  };

  return (
    <Pagina>
      <Encabezado titulo="Para ti" descripcion="Encuentra restaurantes según lo que quieres comer y cuánto quieres gastar." />
      <View style={estilos.bloque}>
        <View style={styles.campoPlato}>
          <Text style={styles.tituloFiltro}>¿Qué te gustaría comer?</Text>
          <TextInput accessibilityLabel="¿Qué te gustaría comer?" placeholder="Ejemplo: sopa"
            placeholderTextColor={colores.texto} value={plato} maxLength={80}
            returnKeyType="search" submitBehavior="submit" onSubmitEditing={buscar}
            onChangeText={(valor) => {
              setPlato(valor);
              setSolicitud(null);
            }}
            style={styles.entrada} />
        </View>
        <Text accessibilityRole="header" style={styles.tituloFiltro}>Tipo de comida</Text>
        {categorias.estado.tipo === "listo" ? (
          <OpcionesFiltro>
            {[{ slug: "", nombre: "Cualquier categoría" }, ...categorias.estado.datos].map((opcion) => (
              <OpcionFiltro key={opcion.slug} etiqueta={opcion.nombre} seleccionada={categoria === opcion.slug}
                onPress={() => {
                  if (opcion.slug === categoria) return;
                  setCategoria(opcion.slug);
                  setSolicitud(null);
                }} />
            ))}
          </OpcionesFiltro>
        ) : (
          <EstadoCatalogo cargando={categorias.estado.tipo === "cargando"} reintentar={categorias.reintentar}
            mensaje={categorias.estado.tipo === "cargando" ? "Cargando categorías…" : "No se pudieron cargar las categorías."} />
        )}
        <OpcionesPresupuesto tope={presupuesto} onChange={(valor) => {
          if (valor === presupuesto) return;
          setPresupuesto(valor);
          setSolicitud(null);
        }} />
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !puedeBuscar || solicitando }}
          disabled={!puedeBuscar || solicitando}
          style={[styles.boton, (!puedeBuscar || solicitando) && styles.deshabilitado]}
          onPress={buscar}>
          <Text style={styles.textoBoton}>Ver recomendaciones</Text>
        </Pressable>
        {!puedeBuscar ? (
          <Text style={estilos.nota}>Escribe un plato, elige una categoría o indica un tope.</Text>
        ) : null}
      </View>

      {estado.tipo === "cargando" || estado.tipo === "error" ? (
        <EstadoCatalogo cargando={solicitando} reintentar={reintentar}
          mensaje={solicitando ? "Buscando recomendaciones…" : "No se pudieron cargar las recomendaciones."} />
      ) : null}

      {estado.tipo === "listo" ? (
        <View style={estilos.bloque}>
          <Text accessibilityRole="header" style={estilos.tituloSeccion}>Sugerencias</Text>
          {estado.datos.length === 0 ? (
            <Text accessibilityLiveRegion="polite" style={estilos.texto}>
              No hay restaurantes que coincidan con tus preferencias. Prueba con otra selección.
            </Text>
          ) : null}
          {mostrarAlternativas ? (
            <Text accessibilityLiveRegion="polite" style={estilos.texto}>
              No encontramos ese plato. Estas opciones coinciden con tus otros criterios.
            </Text>
          ) : null}
          {estado.datos.some(({ restaurante }) => esEjemplo(restaurante)) ? (
            <Text style={estilos.nota}>El catálogo incluye restaurantes de ejemplo.</Text>
          ) : null}
          {estado.datos.map(({ restaurante, categoria_elegida, plato_en_presupuesto, plato_coincidente }) => (
            <View style={styles.resultado} key={restaurante.id}>
              <TarjetaRestaurante restaurante={restaurante} />
              <View style={styles.motivos}>
                <Text style={styles.tituloMotivo}>Por qué aparece</Text>
                {categoria_elegida ? <Text style={estilos.nota}>Coincide con la categoría {categoria_elegida}.</Text> : null}
                {plato_coincidente ? (
                  <Text style={estilos.nota}>El menú incluye {plato_coincidente.nombre}, que coincide con tu búsqueda.</Text>
                ) : null}
                {plato_en_presupuesto ? (
                  <Text style={estilos.nota}>
                    {plato_en_presupuesto.nombre} cuesta {moneda.format(plato_en_presupuesto.precio)} y cabe en tu presupuesto.
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
      ) : null}
    </Pagina>
  );
}

const styles = StyleSheet.create({
  tituloFiltro: { color: colores.tinta, fontSize: tipo.cuerpo, fontWeight: "600" },
  campoPlato: { gap: espacio.sm },
  entrada: {
    minHeight: 48, paddingHorizontal: espacio.md, paddingVertical: espacio.sm,
    backgroundColor: colores.superficie, color: colores.tinta, borderColor: colores.borde,
    borderWidth: 1, borderRadius: radio.lg, fontSize: tipo.cuerpo,
  },
  boton: {
    minHeight: 48, borderRadius: radio.circular, backgroundColor: colores.verde,
    alignItems: "center", justifyContent: "center", paddingHorizontal: espacio.lg,
  },
  deshabilitado: { opacity: 0.52 },
  textoBoton: { color: colores.blanco, fontSize: tipo.cuerpo, fontWeight: "700" },
  resultado: { gap: espacio.sm },
  motivos: { backgroundColor: colores.verdeClaro, borderRadius: radio.md, padding: espacio.md, gap: espacio.xs },
  tituloMotivo: { color: colores.tinta, fontWeight: "700" },
});

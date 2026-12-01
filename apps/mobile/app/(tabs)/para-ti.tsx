import { useEffect, useState } from "react";
import { Keyboard, StyleSheet, Text, TextInput, View } from "react-native";

import { esEjemplo, moneda } from "@/catalogo/catalogo";
import type { Categoria, Restaurante } from "@/catalogo/catalogo";
import { useConsultaCatalogo } from "@/catalogo/consulta";
import {
  guardarPreferencias, leerPreferencias, preferenciasVacias, tienePreferencias,
} from "@/lib/preferencias";
import type { Preferencias } from "@/lib/preferencias";
import { useSesion } from "@/lib/sesion";
import { Boton, Encabezado, EstadoCatalogo, Pagina, TarjetaRestaurante, estilos } from "@/ui/catalogo";
import { OpcionFiltro, OpcionesFiltro, OpcionesPresupuesto } from "@/ui/filtros";
import { colores, espacio, radio } from "@/ui/tema";

type Recomendacion = {
  restaurante: Restaurante;
  categoria_elegida: string | null;
  plato_en_presupuesto: { nombre: string; precio: number } | null;
  plato_coincidente: { nombre: string; precio: number | null } | null;
};

export default function ParaTi() {
  const sesion = useSesion();

  if (sesion === undefined) {
    return <EstadoPreferencias mensaje="Cargando sesión…" />;
  }
  if (!sesion) return <Recomendador iniciales={preferenciasVacias} />;
  return <PreferenciasDeCuenta key={sesion.user.id} usuarioId={sesion.user.id} />;
}

function EstadoPreferencias({ mensaje, reintentar }: { mensaje: string; reintentar?: () => void }) {
  return (
    <Pagina>
      <Encabezado titulo="Para ti" descripcion="Encuentra restaurantes según lo que quieres comer y cuánto quieres gastar." />
      <EstadoCatalogo cargando={!reintentar} mensaje={mensaje} reintentar={reintentar ?? (() => {})} />
    </Pagina>
  );
}

function PreferenciasDeCuenta({ usuarioId }: { usuarioId: string }) {
  const [intento, setIntento] = useState(0);
  const [iniciales, setIniciales] = useState<Preferencias | null>();

  useEffect(() => {
    const control = new AbortController();
    const vencimiento = setTimeout(() => control.abort(), 8000);
    let activa = true;
    void leerPreferencias(usuarioId, control.signal)
      .then((preferencias) => { if (activa) setIniciales(preferencias); })
      .catch(() => { if (activa) setIniciales(null); })
      .finally(() => clearTimeout(vencimiento));
    return () => {
      activa = false;
      clearTimeout(vencimiento);
      control.abort();
    };
  }, [usuarioId, intento]);

  if (iniciales === undefined) return <EstadoPreferencias mensaje="Cargando tus preferencias…" />;
  if (iniciales === null) {
    const reintentar = () => {
      setIniciales(undefined);
      setIntento((anterior) => anterior + 1);
    };
    return <Recomendador iniciales={preferenciasVacias} reintentarPreferencias={reintentar} />;
  }
  return <Recomendador iniciales={iniciales} usuarioId={usuarioId} />;
}

function Recomendador({ iniciales, usuarioId, reintentarPreferencias }: {
  iniciales: Preferencias;
  usuarioId?: string;
  reintentarPreferencias?: () => void;
}) {
  const [categoria, setCategoria] = useState(iniciales.categoria);
  const [presupuesto, setPresupuesto] = useState(iniciales.presupuesto);
  const [plato, setPlato] = useState(iniciales.plato);
  const [guardadas, setGuardadas] = useState(iniciales);
  const [guardando, setGuardando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [solicitud, setSolicitud] = useState<Preferencias | null>(null);
  const categorias = useConsultaCatalogo<Categoria[]>("/v1/categorias");
  const { estado, reintentar } = useConsultaCatalogo<Recomendacion[]>(
    solicitud ? "/v1/recomendaciones" : null, 0, solicitud ? JSON.stringify(solicitud) : undefined,
  );
  const preferencias = { categoria, presupuesto, plato: plato.trim() };
  const puedeBuscar = tienePreferencias(preferencias);
  const hayCambios = preferencias.categoria !== guardadas.categoria
    || preferencias.presupuesto !== guardadas.presupuesto || preferencias.plato !== guardadas.plato;
  const solicitando = estado.tipo === "cargando";
  const mostrarAlternativas = Boolean(solicitud?.plato)
    && estado.tipo === "listo" && estado.datos.length > 0
    && !estado.datos.some((item) => item.plato_coincidente);

  const buscar = () => {
    if (!puedeBuscar || solicitando) return;
    Keyboard.dismiss();
    setSolicitud(preferencias);
    reintentar();
  };

  const guardar = async () => {
    if (!usuarioId || !hayCambios || guardando) return;
    Keyboard.dismiss();
    setGuardando(true);
    setAviso("");
    try {
      await guardarPreferencias(usuarioId, preferencias);
      setGuardadas(preferencias);
      setAviso(puedeBuscar ? "Preferencias guardadas." : "Preferencias borradas.");
    } catch {
      setAviso("No se pudieron guardar tus preferencias. Inténtalo de nuevo.");
    } finally {
      setGuardando(false);
    }
  };

  const cambiarFiltro = () => {
    setAviso("");
    setSolicitud(null);
  };

  return (
    <Pagina>
      <Encabezado titulo="Para ti" descripcion="Encuentra restaurantes según lo que quieres comer y cuánto quieres gastar." />
      {reintentarPreferencias ? (
        <EstadoCatalogo cargando={false} reintentar={reintentarPreferencias}
          mensaje="No se pudieron cargar tus preferencias guardadas." />
      ) : null}
      <View style={estilos.bloque}>
        <View style={styles.campoPlato}>
          <Text style={estilos.etiqueta}>¿Qué te gustaría comer?</Text>
          <TextInput accessibilityLabel="¿Qué te gustaría comer?" placeholder="Ejemplo: sopa"
            placeholderTextColor={colores.texto} value={plato} maxLength={80}
            returnKeyType="search" submitBehavior="submit" onSubmitEditing={buscar}
            onChangeText={(valor) => {
              setPlato(valor);
              cambiarFiltro();
            }}
            style={estilos.entrada} />
        </View>
        <Text accessibilityRole="header" style={estilos.etiqueta}>Tipo de comida</Text>
        {categorias.estado.tipo === "listo" ? (
          <OpcionesFiltro>
            {[{ slug: "", nombre: "Cualquier categoría" }, ...categorias.estado.datos].map((opcion) => (
              <OpcionFiltro key={opcion.slug} etiqueta={opcion.nombre} seleccionada={categoria === opcion.slug}
                onPress={() => {
                  if (opcion.slug === categoria) return;
                  setCategoria(opcion.slug);
                  cambiarFiltro();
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
          cambiarFiltro();
        }} />
        <Boton disabled={!puedeBuscar || solicitando} onPress={buscar}>
          Ver recomendaciones
        </Boton>
        {usuarioId ? (
          <Boton disabled={!hayCambios || guardando} onPress={guardar}>
            {guardando ? "Guardando…" : !puedeBuscar && hayCambios ? "Borrar preferencias" : "Guardar preferencias"}
          </Boton>
        ) : null}
        {aviso ? <Text accessibilityLiveRegion="polite" style={estilos.texto}>{aviso}</Text> : null}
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
  campoPlato: { gap: espacio.sm },
  resultado: { gap: espacio.sm },
  motivos: { backgroundColor: colores.verdeClaro, borderRadius: radio.md, padding: espacio.md, gap: espacio.xs },
  tituloMotivo: { color: colores.tinta, fontWeight: "700" },
});

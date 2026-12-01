import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { moneda } from "@/catalogo/catalogo";
import { colores, espacio, radio, tipo } from "@/ui/tema";

export const topesPorPlato = [10000, 20000, 30000];

export function OpcionesFiltro({ children }: { children: ReactNode }) {
  return <View style={styles.opciones}>{children}</View>;
}

export function OpcionFiltro({
  etiqueta, seleccionada, onPress,
}: {
  etiqueta: string; seleccionada: boolean; onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={etiqueta}
      accessibilityState={{ selected: seleccionada }} onPress={onPress}
      style={[styles.opcion, seleccionada && styles.seleccionada]}>
      <Text style={[styles.etiqueta, seleccionada && styles.textoSeleccionado]}>{etiqueta}</Text>
    </Pressable>
  );
}

export function OpcionesPresupuesto({
  tope, onChange,
}: {
  tope: number | undefined; onChange: (tope: number | undefined) => void;
}) {
  return (
    <View style={styles.grupo}>
      <Text accessibilityRole="header" style={styles.titulo}>Presupuesto por plato</Text>
      <OpcionesFiltro>
        {[undefined, ...topesPorPlato].map((valor) => (
          <OpcionFiltro key={valor ?? "sin-tope"}
            etiqueta={valor === undefined ? "Sin tope" : `Hasta ${moneda.format(valor)}`}
            seleccionada={tope === valor} onPress={() => onChange(valor)} />
        ))}
      </OpcionesFiltro>
    </View>
  );
}

const styles = StyleSheet.create({
  grupo: { gap: espacio.sm },
  titulo: { color: colores.tinta, fontSize: tipo.cuerpo, fontWeight: "600" },
  opciones: { flexDirection: "row", flexWrap: "wrap", gap: espacio.sm },
  opcion: {
    minHeight: 44, justifyContent: "center", paddingHorizontal: espacio.md, borderRadius: radio.circular,
    backgroundColor: colores.superficie, borderColor: colores.borde, borderWidth: 1,
  },
  seleccionada: { borderColor: colores.verde, backgroundColor: colores.verde },
  etiqueta: { color: colores.tinta, fontSize: tipo.detalle, fontWeight: "600" },
  textoSeleccionado: { color: colores.blanco },
});

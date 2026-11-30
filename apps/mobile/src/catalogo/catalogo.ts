import type { ImageSourcePropType } from "react-native";

export type Categoria = { nombre: string; slug: string };

type Plato = { id: string; nombre: string; descripcion: string | null; precio: number | null };
export type Horario = { id: string; dia_semana: number; abre: string | null; cierra: string | null; cerrado: boolean };

export type Restaurante = {
  id: string;
  nombre: string;
  categorias: Categoria | null;
  direccion: string | null;
  descripcion: string | null;
  platos: Plato[];
  horarios: Horario[];
};

const ejemplos = new Set([
  "33333333-0000-0000-0000-000000000001",
  "33333333-0000-0000-0000-000000000002",
  "33333333-0000-0000-0000-000000000003",
]);
const imagenes: Record<string, ImageSourcePropType> = {
  tipica: require("../../assets/catalogo/boyacense.jpg"),
  parrilla: require("../../assets/catalogo/parrilla.jpg"),
  "panaderia-cafe": require("../../assets/catalogo/cafe.jpg"),
  vegetariana: require("../../assets/catalogo/vegetariana.jpg"),
};

export const imagenDestacada = imagenes.tipica;

export function imagenRestaurante(restaurante: Restaurante) {
  return restaurante.categorias ? imagenes[restaurante.categorias.slug] : undefined;
}

export function esEjemplo(restaurante: Restaurante) {
  return ejemplos.has(restaurante.id);
}

export const moneda = new Intl.NumberFormat("es-CO", {
  style: "currency", currency: "COP", maximumFractionDigits: 0,
});

export const dias = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

import { Platform } from "react-native";

export const colores = {
  fondo: "#F8F6EE",
  superficie: "#FFFDF8",
  tinta: "#20362A",
  texto: "#586257",
  verde: "#254936",
  verdeClaro: "#E5EDE0",
  borde: "#E4E1D5",
  crema: "#FFF4DA",
  blanco: "#FFFFFF",
};

export const espacio = { xs: 4, sm: 8, md: 12, lg: 16, xl: 22, xxl: 32 };
export const radio = { md: 14, lg: 20, xl: 26, circular: 999 };

export const tipo = {
  editorial: Platform.select({ ios: "Georgia", default: "serif" }),
  cuerpo: 15,
  detalle: 13,
  seccion: 24,
  titulo: 34,
};

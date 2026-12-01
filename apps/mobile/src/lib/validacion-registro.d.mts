export type ErroresRegistro = Partial<
  Record<"correo" | "contrasena" | "confirmacion", string>
>;

export type ResultadoValidacionRegistro = {
  correoNormalizado: string;
  errores: ErroresRegistro;
  valido: boolean;
};

export function validarRegistro(
  correo: string,
  contrasena: string,
  confirmacion: string,
): ResultadoValidacionRegistro;

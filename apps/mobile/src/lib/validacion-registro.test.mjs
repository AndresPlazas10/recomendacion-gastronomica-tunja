import assert from "node:assert/strict";
import test from "node:test";

import { validarRegistro } from "./validacion-registro.mjs";

test("acepta un registro válido y normaliza el correo", () => {
  const resultado = validarRegistro("  Persona@Ejemplo.com  ", "clave-segura", "clave-segura");

  assert.equal(resultado.valido, true);
  assert.equal(resultado.correoNormalizado, "persona@ejemplo.com");
  assert.deepEqual(resultado.errores, {});
});

test("marca los campos obligatorios y el correo inválido", () => {
  const resultado = validarRegistro("", "", "");

  assert.equal(resultado.valido, false);
  assert.match(resultado.errores.correo, /correo electrónico/);
  assert.match(resultado.errores.contrasena, /contraseña/);
  assert.match(resultado.errores.confirmacion, /Confirma/);
});

test("rechaza un correo mal formado", () => {
  const resultado = validarRegistro("no-es-correo", "clave-segura", "clave-segura");

  assert.equal(resultado.valido, false);
  assert.match(resultado.errores.correo, /válido/);
});

test("rechaza contraseñas cortas o distintas", () => {
  const resultado = validarRegistro("persona@ejemplo.com", "corta", "diferente");

  assert.equal(resultado.valido, false);
  assert.match(resultado.errores.contrasena, /8 caracteres/);
  assert.match(resultado.errores.confirmacion, /no coinciden/);
});

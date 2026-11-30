import assert from "node:assert/strict";
import test from "node:test";

import { enviarRegistro } from "./registro-supabase.mjs";

const URL_CONFIRMACION = "recomendatunja://auth/confirmacion";

test("envía las credenciales al servicio de registro", async () => {
  let credencialesRecibidas;
  const auth = {
    async signUp(credenciales) {
      credencialesRecibidas = credenciales;
      return { error: null };
    },
  };

  const resultado = await enviarRegistro(auth, "persona@ejemplo.com", "clave-segura", URL_CONFIRMACION);

  assert.deepEqual(credencialesRecibidas, {
    email: "persona@ejemplo.com",
    password: "clave-segura",
    options: { emailRedirectTo: URL_CONFIRMACION },
  });
  assert.deepEqual(resultado, { ok: true });
});

test("maneja duplicados con el mismo resultado genérico que otros errores", async () => {
  const auth = {
    async signUp() {
      return { error: new Error("User already registered") };
    },
  };

  assert.deepEqual(await enviarRegistro(auth, "persona@ejemplo.com", "clave-segura", URL_CONFIRMACION), {
    ok: false,
  });
});

test("maneja fallos de red sin propagar detalles internos", async () => {
  const auth = {
    async signUp() {
      throw new Error("network error");
    },
  };

  assert.deepEqual(await enviarRegistro(auth, "persona@ejemplo.com", "clave-segura", URL_CONFIRMACION), {
    ok: false,
  });
});

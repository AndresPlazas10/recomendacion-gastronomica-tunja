import { afterEach, expect, jest, test } from "@jest/globals";
import { render, screen, userEvent } from "@testing-library/react-native";
import type { Session, SupabaseClient } from "@supabase/supabase-js";

import ParaTi from "../app/(tabs)/para-ti";
import Perfil from "../app/(tabs)/perfil";
import { env } from "@/lib/env";
import { ProveedorSesion } from "@/lib/sesion";
import { getSupabaseClient } from "@/lib/supabase";

jest.mock("expo-router", () => ({ Link: "Link" }));
jest.mock("@expo/vector-icons/Ionicons", () => "Ionicons");
jest.mock("react-native-safe-area-context", () => ({
  SafeAreaView: jest.requireActual<typeof import("react-native")>("react-native").View,
}));
jest.mock("@/lib/env", () => ({
  env: { apiUrl: "http://api.test" },
  envConfigurado: true,
}));
jest.mock("@/lib/supabase", () => ({ getSupabaseClient: jest.fn() }));

const CATEGORIA = { nombre: "Saludable", slug: "saludable" };
const URL_RECOMENDACIONES = env.apiUrl + "/v1/recomendaciones";

afterEach(() => {
  jest.restoreAllMocks();
  jest.mocked(getSupabaseClient).mockReset();
});

function respuesta(contenido: unknown, estado = 200) {
  return Promise.resolve(new Response(JSON.stringify(contenido), { status: estado }));
}

function simularSesion(conCuenta: boolean) {
  let cambiarSesion: (evento: string, sesion: Session | null) => void;
  const leerPreferencias = jest.fn(async () => ({
    data: { categoria: "saludable", presupuesto: 20000, plato: "Café de origen" },
    error: null,
  }));
  const seleccionarCuenta = jest.fn<(columna: string, valor: string) => {
    abortSignal: () => { maybeSingle: typeof leerPreferencias };
  }>(() => ({
    abortSignal: () => ({ maybeSingle: leerPreferencias }),
  }));
  const usuarioId = "usuario-de-prueba";
  const cliente = {
    auth: {
      onAuthStateChange: (callback: typeof cambiarSesion) => {
        cambiarSesion = callback;
        callback("INITIAL_SESSION", conCuenta ? { user: { id: usuarioId } } as Session : null);
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      },
      startAutoRefresh: jest.fn(),
      stopAutoRefresh: jest.fn(),
      signOut: jest.fn<SupabaseClient["auth"]["signOut"]>(async () => {
        cambiarSesion("SIGNED_OUT", null);
        return { error: null };
      }),
    },
    from: () => ({ select: () => ({ eq: seleccionarCuenta }) }),
  };
  jest.mocked(getSupabaseClient).mockReturnValue(cliente as unknown as SupabaseClient);
  return { cerrarSesion: cliente.auth.signOut, leerPreferencias, seleccionarCuenta, usuarioId };
}

test("al cerrar sesión quita los filtros privados y mantiene la consulta de visitante", async () => {
  const { cerrarSesion, leerPreferencias, seleccionarCuenta, usuarioId } = simularSesion(true);
  const fetchSimulado = jest.spyOn(globalThis, "fetch").mockImplementation((url) => (
    url === URL_RECOMENDACIONES ? respuesta([]) : respuesta([CATEGORIA])
  ));
  const usuario = userEvent.setup();

  await render(<ProveedorSesion><Perfil /><ParaTi /></ProveedorSesion>);

  await screen.findByDisplayValue("Café de origen");
  expect(await screen.findByRole("button", { name: "Saludable" })).toBeSelected();
  expect(screen.getByRole("button", { name: /Hasta .*20\.000/ })).toBeSelected();
  expect(seleccionarCuenta).toHaveBeenCalledWith("usuario_id", usuarioId);

  await usuario.press(screen.getByRole("button", { name: "Cerrar sesión" }));

  expect(cerrarSesion).toHaveBeenCalledWith({ scope: "local" });
  expect(screen.queryByDisplayValue("Café de origen")).toBeNull();
  expect(screen.queryByRole("button", { name: "Guardar preferencias" })).toBeNull();
  expect(await screen.findByRole("button", { name: "Cualquier categoría" })).toBeSelected();
  expect(screen.getByRole("button", { name: "Sin tope" })).toBeSelected();
  expect(leerPreferencias).toHaveBeenCalledTimes(1);

  await usuario.type(screen.getByLabelText("¿Qué te gustaría comer?"), "sopa");
  await usuario.press(screen.getByRole("button", { name: "Ver recomendaciones" }));
  await screen.findByText("No hay restaurantes que coincidan con tus preferencias. Prueba con otra selección.");
  expect(fetchSimulado).toHaveBeenCalledWith(URL_RECOMENDACIONES, expect.objectContaining({
    body: JSON.stringify({ categoria: "", plato: "sopa" }),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  }));
});

test.each([
  { modo: "visitante", conCuenta: false },
  { modo: "cuenta autenticada", conCuenta: true },
])("reintenta con los mismos filtros como $modo tras un fallo de conexión", async ({ conCuenta }) => {
  simularSesion(conCuenta);
  const recomendar = jest.fn<() => Promise<Response>>()
    .mockRejectedValueOnce(new TypeError("sin conexión"))
    .mockImplementationOnce(() => respuesta([]));
  const fetchSimulado = jest.spyOn(globalThis, "fetch").mockImplementation((url) => (
    url === URL_RECOMENDACIONES ? recomendar() : respuesta([CATEGORIA])
  ));
  const usuario = userEvent.setup();

  await render(<ProveedorSesion><ParaTi /></ProveedorSesion>);

  const campo = await screen.findByLabelText("¿Qué te gustaría comer?");
  await usuario.clear(campo);
  await usuario.type(campo, "sopa");
  await usuario.press(screen.getByRole("button", { name: "Ver recomendaciones" }));
  await screen.findByText("No se pudieron cargar las recomendaciones.");
  expect(screen.queryByText("Sugerencias")).toBeNull();

  await usuario.press(screen.getByRole("button", { name: "Reintentar" }));

  await screen.findByText("No hay restaurantes que coincidan con tus preferencias. Prueba con otra selección.");
  expect(screen.queryByText("No se pudieron cargar las recomendaciones.")).toBeNull();
  const cuerpos = fetchSimulado.mock.calls
    .filter(([url]) => url === URL_RECOMENDACIONES)
    .map(([, opciones]) => opciones?.body);
  const filtros = conCuenta
    ? { categoria: "saludable", presupuesto: 20000, plato: "sopa" }
    : { categoria: "", plato: "sopa" };
  const cuerpo = JSON.stringify(filtros);
  expect(cuerpos).toEqual([cuerpo, cuerpo]);
});

import { getSupabaseClient } from "./supabase";

export type Preferencias = { categoria: string; presupuesto?: number; plato: string };

export const preferenciasVacias: Preferencias = { categoria: "", plato: "" };

export function tienePreferencias({ categoria, presupuesto, plato }: Preferencias) {
  return Boolean(categoria || plato) || presupuesto !== undefined;
}

export async function leerPreferencias(usuarioId: string, signal: AbortSignal): Promise<Preferencias> {
  const { data, error } = await getSupabaseClient().from("preferencias_recomendador")
    .select("categoria, presupuesto, plato").eq("usuario_id", usuarioId).abortSignal(signal).maybeSingle();
  if (error) throw error;
  return data ? {
    categoria: data.categoria ?? "",
    presupuesto: data.presupuesto ?? undefined,
    plato: data.plato ?? "",
  } : preferenciasVacias;
}

export async function guardarPreferencias(usuarioId: string, preferencias: Preferencias) {
  const tabla = getSupabaseClient().from("preferencias_recomendador");
  const { error } = tienePreferencias(preferencias)
    ? await tabla.upsert({
      usuario_id: usuarioId,
      categoria: preferencias.categoria || null,
      presupuesto: preferencias.presupuesto ?? null,
      plato: preferencias.plato || null,
    }, { onConflict: "usuario_id" })
    : await tabla.delete().eq("usuario_id", usuarioId);
  if (error) throw error;
}

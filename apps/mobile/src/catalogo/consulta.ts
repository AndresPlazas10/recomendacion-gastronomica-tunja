import { useEffect, useState } from "react";

import { env } from "@/lib/env";

type Estado<T> =
  | { tipo: "inactivo" | "cargando" }
  | { tipo: "listo"; datos: T }
  | { tipo: "error"; codigo?: number };

export function rutaRestaurantes(q = "", categoria = "", presupuesto?: number) {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  if (categoria) params.set("categoria", categoria);
  if (presupuesto !== undefined) params.set("presupuesto", String(presupuesto));
  const query = params.toString();
  return query ? `/v1/restaurantes?${query}` : "/v1/restaurantes";
}

export function useConsultaCatalogo<T>(ruta: string | null, demora = 0, cuerpo?: string) {
  const [intento, setIntento] = useState(0);
  const [respuesta, setRespuesta] = useState<{ clave: string; estado: Estado<T> }>();
  const clave = JSON.stringify([ruta, intento, cuerpo]);
  const estado: Estado<T> = ruta === null ? { tipo: "inactivo" }
    : respuesta?.clave === clave ? respuesta.estado : { tipo: "cargando" };

  useEffect(() => {
    if (ruta === null) return;
    const control = new AbortController();
    let activa = true;
    let vencimiento: ReturnType<typeof setTimeout>;
    const espera = setTimeout(async () => {
      vencimiento = setTimeout(() => control.abort(), 8000);
      try {
        const url = env.apiUrl.replace(/\/+$/, "") + ruta;
        const response = await fetch(url, cuerpo === undefined
          ? { signal: control.signal }
          : {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: cuerpo,
            signal: control.signal,
          });
        const resultado: Estado<T> = response.ok
          ? { tipo: "listo", datos: await response.json() as T }
          : { tipo: "error", codigo: response.status };
        if (activa) setRespuesta({ clave, estado: resultado });
      } catch {
        if (activa) setRespuesta({ clave, estado: { tipo: "error" } });
      } finally {
        clearTimeout(vencimiento);
      }
    }, demora);
    return () => {
      activa = false;
      clearTimeout(espera);
      clearTimeout(vencimiento);
      control.abort();
    };
  }, [clave, cuerpo, demora, ruta]);

  return { estado, reintentar: () => setIntento((previo) => previo + 1) };
}

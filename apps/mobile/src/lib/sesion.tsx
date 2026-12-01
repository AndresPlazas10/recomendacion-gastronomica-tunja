import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { AppState, Platform } from "react-native";

import { envConfigurado } from "./env";
import { getSupabaseClient } from "./supabase";

const ContextoSesion = createContext<Session | null | undefined>(undefined);

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Session | null | undefined>(
    envConfigurado ? undefined : null,
  );

  useEffect(() => {
    if (!envConfigurado) return;

    const { auth } = getSupabaseClient();
    const { data: { subscription } } = auth.onAuthStateChange((_evento, actual) => {
      setSesion(actual);
    });

    const actualizarRenovacion = (estado: string) => {
      if (estado === "active") void auth.startAutoRefresh();
      else void auth.stopAutoRefresh();
    };
    const app = Platform.OS === "web" ? null : AppState.addEventListener("change", actualizarRenovacion);
    if (app && AppState.currentState) actualizarRenovacion(AppState.currentState);
    return () => {
      subscription.unsubscribe();
      app?.remove();
      if (app) void auth.stopAutoRefresh();
    };
  }, []);

  return <ContextoSesion.Provider value={sesion}>{children}</ContextoSesion.Provider>;
}

export function useSesion() {
  return useContext(ContextoSesion);
}

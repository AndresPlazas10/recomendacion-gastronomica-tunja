import { useState } from "react";
import { Text, View } from "react-native";

import { useSesion } from "@/lib/sesion";
import { getSupabaseClient } from "@/lib/supabase";
import { Accion, Boton, Encabezado, Pagina, estilos } from "@/ui/catalogo";

export default function Perfil() {
  const sesion = useSesion();
  const [cerrando, setCerrando] = useState(false);
  const [error, setError] = useState(false);

  const cerrar = async () => {
    if (cerrando) return;
    setCerrando(true);
    setError(false);
    try {
      const { error } = await getSupabaseClient().auth.signOut({ scope: "local" });
      if (error) throw error;
    } catch {
      setError(true);
    } finally {
      setCerrando(false);
    }
  };

  return (
    <Pagina>
      {sesion === undefined ? (
        <Encabezado titulo="Perfil" descripcion="Cargando sesión…" />
      ) : sesion ? (
        <>
          <Encabezado titulo="Perfil" descripcion="Sesión iniciada." />
          <View style={estilos.bloque}>
            <Accion href="/para-ti">Mis preferencias</Accion>
            <Boton onPress={cerrar} disabled={cerrando}>{cerrando ? "Cerrando sesión…" : "Cerrar sesión"}</Boton>
            {error ? <Text accessibilityLiveRegion="polite" style={estilos.texto}>No se pudo cerrar sesión. Inténtalo de nuevo.</Text> : null}
          </View>
        </>
      ) : (
        <>
          <Encabezado titulo="Perfil" descripcion="Estás explorando como visitante." />
          <Accion href="/auth/iniciar-sesion">Iniciar sesión</Accion>
          <Accion href="/auth/registro">Crear una cuenta</Accion>
        </>
      )}
    </Pagina>
  );
}

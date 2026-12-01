import { Redirect } from "expo-router";
import { useState } from "react";
import { Keyboard, Text, TextInput, View } from "react-native";

import { envConfigurado } from "@/lib/env";
import { useSesion } from "@/lib/sesion";
import { getSupabaseClient } from "@/lib/supabase";
import { Boton, Encabezado, Pagina, estilos } from "@/ui/catalogo";

export default function IniciarSesion() {
  const sesion = useSesion();
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);
  const correoNormalizado = correo.trim().toLowerCase();
  const puedeIngresar = Boolean(correoNormalizado && contrasena) && !enviando && envConfigurado;

  if (sesion) return <Redirect href="/perfil" />;

  const ingresar = async () => {
    if (!puedeIngresar) return;
    Keyboard.dismiss();
    setMensaje("");
    setEnviando(true);
    try {
      const { error } = await getSupabaseClient().auth.signInWithPassword({
        email: correoNormalizado,
        password: contrasena,
      });
      if (error?.code === "email_not_confirmed") {
        setMensaje("Confirma tu correo para iniciar sesión.");
      } else if (error?.code === "invalid_credentials") {
        setMensaje("Revisa tu correo y contraseña e inténtalo de nuevo.");
      } else if (error) {
        throw error;
      }
    } catch {
      setMensaje("No se pudo iniciar sesión. Inténtalo de nuevo.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Pagina>
      <Encabezado titulo="Iniciar sesión" descripcion="Entra con tu cuenta de Sabores de Tunja." />
      <View style={estilos.bloque}>
        <Text style={estilos.etiqueta}>Correo electrónico</Text>
        <TextInput accessibilityLabel="Correo electrónico" value={correo} onChangeText={setCorreo}
          autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email"
          editable={!enviando} style={estilos.entrada} />
        <Text style={estilos.etiqueta}>Contraseña</Text>
        <TextInput accessibilityLabel="Contraseña" value={contrasena} onChangeText={setContrasena}
          autoCapitalize="none" secureTextEntry autoComplete="current-password"
          editable={!enviando} returnKeyType="go" onSubmitEditing={ingresar} style={estilos.entrada} />
        {!envConfigurado || mensaje ? (
          <Text accessibilityLiveRegion="polite" accessibilityRole="alert" style={estilos.texto}>
            {envConfigurado ? mensaje : "Configura Supabase para iniciar sesión."}
          </Text>
        ) : null}
        <Boton disabled={!puedeIngresar} onPress={ingresar}>
          {enviando ? "Iniciando sesión…" : "Entrar"}
        </Boton>
      </View>
    </Pagina>
  );
}

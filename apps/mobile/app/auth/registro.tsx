import { useEffect, useState } from "react";
import { createURL } from "expo-linking";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";

import { env, envConfigurado } from "@/lib/env";
import { enviarRegistro } from "@/lib/registro-supabase.mjs";
import { validarRegistro } from "@/lib/validacion-registro.mjs";
import type { ErroresRegistro } from "@/lib/validacion-registro.mjs";
import { getSupabaseClient } from "@/lib/supabase";

type EstadoRegistro = "listo" | "enviando" | "completado";
type Mensaje = { tipo: "error" | "exito"; texto: string } | null;
type Campo = "correo" | "contrasena" | "confirmacion";

const MENSAJE_ERROR_REGISTRO =
  "No se pudo completar el registro. Verifica los datos e inténtalo de nuevo; si ya tienes una cuenta, inicia sesión.";

async function consultarApi(): Promise<string> {
  try {
    const respuesta = await fetch(`${env.apiUrl}/health`);
    return respuesta.ok ? "disponible" : "no disponible";
  } catch {
    return "no disponible";
  }
}

export default function Registro() {
  const [correo, setCorreo] = useState("");
  const [contrasena, setContrasena] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [errores, setErrores] = useState<ErroresRegistro>({});
  const [mensaje, setMensaje] = useState<Mensaje>(null);
  const [estado, setEstado] = useState<EstadoRegistro>("listo");

  const [estadoApi, setEstadoApi] = useState("verificando");

  const verificarApi = () => {
    setEstadoApi("verificando");
    void consultarApi().then(setEstadoApi);
  };

  useEffect(() => {
    let activa = true;
    void consultarApi().then((resultado) => {
      if (activa) setEstadoApi(resultado);
    });
    return () => {
      activa = false;
    };
  }, []);

  const actualizarCampo = (campo: Campo, valor: string) => {
    if (campo === "correo") setCorreo(valor);
    if (campo === "contrasena") setContrasena(valor);
    if (campo === "confirmacion") setConfirmacion(valor);
    setErrores((anteriores) => ({ ...anteriores, [campo]: undefined }));
    setMensaje(null);
    setEstado("listo");
  };

  const registrar = async () => {
    const validacion = validarRegistro(correo, contrasena, confirmacion);
    setErrores(validacion.errores);
    setMensaje(null);

    if (!validacion.valido) return;
    if (!envConfigurado) {
      setMensaje({
        tipo: "error",
        texto: "El registro no está disponible: falta configurar Supabase en la app.",
      });
      return;
    }

    setEstado("enviando");
    try {
      const resultado = await enviarRegistro(
        getSupabaseClient().auth,
        validacion.correoNormalizado,
        contrasena,
        createURL("auth/confirmacion"),
      );

      if (!resultado.ok) {
        setMensaje({ tipo: "error", texto: MENSAJE_ERROR_REGISTRO });
        return;
      }

      setEstado("completado");
      setMensaje({
        tipo: "exito",
        texto:
          "Tu cuenta fue creada. Si se requiere confirmar el correo, revisa tu bandeja de entrada.",
      });
    } catch {
      setMensaje({ tipo: "error", texto: MENSAJE_ERROR_REGISTRO });
    } finally {
      setEstado((actual) => (actual === "completado" ? actual : "listo"));
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.pantalla}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <StatusBar style="dark" />
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.encabezado}>
          <Text style={styles.marca}>SABORES DE TUNJA</Text>
          <Text style={styles.titulo}>Crea tu cuenta</Text>
          <Text style={styles.subtitulo}>
            Regístrate para descubrir restaurantes según tus preferencias.
          </Text>
        </View>

        <View style={styles.formulario}>
          <View style={styles.grupoCampo}>
            <Text style={styles.etiqueta}>Correo electrónico</Text>
            <TextInput
              accessibilityLabel="Correo electrónico"
              accessibilityHint={errores.correo ?? "Ingresa una dirección de correo válida."}
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              onChangeText={(valor) => actualizarCampo("correo", valor)}
              placeholder="tu@correo.com"
              returnKeyType="next"
              textContentType="emailAddress"
              value={correo}
              style={[styles.campo, errores.correo ? styles.campoInvalido : null]}
            />
            {errores.correo ? <Text style={styles.errorCampo}>{errores.correo}</Text> : null}
          </View>

          <View style={styles.grupoCampo}>
            <Text style={styles.etiqueta}>Contraseña</Text>
            <TextInput
              accessibilityLabel="Contraseña"
              accessibilityHint={errores.contrasena ?? "Usa al menos 8 caracteres."}
              autoCapitalize="none"
              autoComplete="new-password"
              onChangeText={(valor) => actualizarCampo("contrasena", valor)}
              placeholder="Mínimo 8 caracteres"
              secureTextEntry
              textContentType="newPassword"
              value={contrasena}
              style={[styles.campo, errores.contrasena ? styles.campoInvalido : null]}
            />
            {errores.contrasena ? (
              <Text style={styles.errorCampo}>{errores.contrasena}</Text>
            ) : null}
          </View>

          <View style={styles.grupoCampo}>
            <Text style={styles.etiqueta}>Confirma tu contraseña</Text>
            <TextInput
              accessibilityLabel="Confirma tu contraseña"
              accessibilityHint={errores.confirmacion ?? "Repite la contraseña."}
              autoCapitalize="none"
              autoComplete="new-password"
              onChangeText={(valor) => actualizarCampo("confirmacion", valor)}
              placeholder="Escribe de nuevo tu contraseña"
              returnKeyType="done"
              secureTextEntry
              textContentType="newPassword"
              value={confirmacion}
              style={[styles.campo, errores.confirmacion ? styles.campoInvalido : null]}
            />
            {errores.confirmacion ? (
              <Text style={styles.errorCampo}>{errores.confirmacion}</Text>
            ) : null}
          </View>

          {mensaje ? (
            <Text
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              style={mensaje.tipo === "error" ? styles.mensajeError : styles.mensajeExito}
            >
              {mensaje.texto}
            </Text>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={estado !== "listo"}
            onPress={registrar}
            style={({ pressed }) => [
              styles.boton,
              pressed && estado === "listo" ? styles.botonPresionado : null,
              estado !== "listo" ? styles.botonDeshabilitado : null,
            ]}
          >
            <Text style={styles.textoBoton}>
              {estado === "enviando"
                ? "Creando cuenta…"
                : estado === "completado"
                  ? "Cuenta creada"
                  : "Crear cuenta"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.estadoServicio}>
          <Text style={styles.textoServicio}>Conexión con la API: {estadoApi}</Text>
          <Pressable accessibilityRole="button" onPress={() => void verificarApi()}>
            <Text style={styles.enlace}>Volver a comprobar</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: "#f7f8f5" },
  contenido: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
    paddingVertical: 40,
  },
  encabezado: { marginBottom: 28 },
  marca: { color: "#39745b", fontSize: 12, fontWeight: "700", letterSpacing: 1.5 },
  titulo: { color: "#1d2b24", fontSize: 30, fontWeight: "700", marginTop: 10 },
  subtitulo: { color: "#5b665f", fontSize: 16, lineHeight: 23, marginTop: 8 },
  formulario: { gap: 18 },
  grupoCampo: { gap: 7 },
  etiqueta: { color: "#26352d", fontSize: 14, fontWeight: "600" },
  campo: {
    backgroundColor: "#fff",
    borderColor: "#d8dfda",
    borderRadius: 10,
    borderWidth: 1,
    color: "#1d2b24",
    fontSize: 16,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  campoInvalido: { borderColor: "#b42318" },
  errorCampo: { color: "#b42318", fontSize: 13 },
  mensajeError: {
    backgroundColor: "#fff0ee",
    borderRadius: 8,
    color: "#8f1d14",
    lineHeight: 20,
    padding: 12,
  },
  mensajeExito: {
    backgroundColor: "#e8f4ec",
    borderRadius: 8,
    color: "#24583c",
    lineHeight: 20,
    padding: 12,
  },
  boton: {
    alignItems: "center",
    backgroundColor: "#39745b",
    borderRadius: 10,
    justifyContent: "center",
    marginTop: 4,
    minHeight: 52,
  },
  botonPresionado: { backgroundColor: "#2b5e48" },
  botonDeshabilitado: { opacity: 0.65 },
  textoBoton: { color: "#fff", fontSize: 16, fontWeight: "700" },
  estadoServicio: { alignItems: "center", gap: 6, marginTop: 28 },
  textoServicio: { color: "#68736c", fontSize: 12 },
  enlace: { color: "#39745b", fontSize: 13, fontWeight: "600", padding: 6 },
});

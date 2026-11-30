export async function enviarRegistro(auth, correo, contrasena, emailRedirectTo) {
  try {
    const { error } = await auth.signUp({
      email: correo,
      password: contrasena,
      options: { emailRedirectTo },
    });
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}

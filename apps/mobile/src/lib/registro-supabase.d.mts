type ClienteAuth = {
  signUp(credenciales: {
    email: string;
    password: string;
    options: { emailRedirectTo: string };
  }): Promise<{ error: unknown }>;
};

export function enviarRegistro(
  auth: ClienteAuth,
  correo: string,
  contrasena: string,
  emailRedirectTo: string,
): Promise<{ ok: boolean }>;

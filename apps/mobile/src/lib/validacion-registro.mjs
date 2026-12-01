const formatoCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validarRegistro(correo, contrasena, confirmacion) {
  const correoNormalizado = correo.trim().toLowerCase();
  const errores = {};

  if (!correoNormalizado) {
    errores.correo = "Ingresa tu correo electrónico.";
  } else if (!formatoCorreo.test(correoNormalizado)) {
    errores.correo = "Ingresa un correo electrónico válido.";
  }

  if (!contrasena) {
    errores.contrasena = "Ingresa una contraseña.";
  } else if (contrasena.length < 8) {
    errores.contrasena = "La contraseña debe tener al menos 8 caracteres.";
  }

  if (!confirmacion) {
    errores.confirmacion = "Confirma tu contraseña.";
  } else if (contrasena !== confirmacion) {
    errores.confirmacion = "Las contraseñas no coinciden.";
  }

  return {
    correoNormalizado,
    errores,
    valido: Object.keys(errores).length === 0,
  };
}

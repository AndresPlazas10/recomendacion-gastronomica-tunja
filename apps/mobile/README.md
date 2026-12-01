# App móvil (Expo + TypeScript)

Cliente móvil Android/iOS con Expo SDK 58.

## Inicio

```bash
cp ../../.env.example .env    # completar EXPO_PUBLIC_*
npm install
npx expo start
```

- `a` abre Android, `i` abre iOS.
- El catálogo se puede explorar como visitante mediante la API configurada en `EXPO_PUBLIC_API_URL`. Perfil da acceso al registro, cuya pantalla verifica `GET /health` de la API.
- En **Para ti**, un visitante puede escribir un plato, elegir un tipo de comida y fijar un tope por plato. Las sugerencias muestran qué platos y criterios coincidieron.

## Calidad

```bash
npx tsc --noEmit
npx eslint .
npm test
npx expo-doctor
```

El registro usa Supabase Auth por correo y contraseña. La contraseña debe tener al menos 8 caracteres; al registrar un usuario, la migración de Supabase crea su perfil asociado.

En Supabase, agrega `recomendatunja://auth/confirmacion` a **Authentication → URL Configuration → Redirect URLs** para las compilaciones móviles. Usa una compilación de desarrollo para probar el regreso a la app. El servidor alojado de Supabase rechaza las redirecciones a la IP privada que usa Expo Go en modo LAN. En la versión web, autoriza también la URL de esa plataforma si se usa para registrar cuentas.

El enlace verifica el correo en Supabase y luego abre la pantalla de confirmación. La pantalla permite regresar a Inicio. El registro no inicia sesión automáticamente cuando se abre ese enlace.

Para instalar la compilación de desarrollo en un dispositivo Android conectado, ejecuta `npx expo run:android --device` desde `apps/mobile`. Si la compilación ya está instalada, inicia Metro con `npx expo start --dev-client` y conecta la app al servidor antes de probar el enlace.

## Estructura

```
app/                  rutas (Expo Router)
assets/catalogo/      imágenes ilustrativas del catálogo
src/catalogo/         tipos, imágenes y consultas del catálogo
src/lib/              Supabase, variables de entorno y registro
src/ui/               tema y componentes de catálogo
```

## Notas

- Los restaurantes de prueba provienen del seed de Supabase. Las imágenes locales son ilustrativas y se generaron con la herramienta de imágenes de Codex a partir de un encargo de fotografía gastronómica realista de cuchuco con arepa, res a la brasa con papa criolla, capuchino con almojábana y un tazón de verduras asadas.

- Los tokens de sesión se guardan con `expo-secure-store`.
- La ubicación se solicitará con `expo-location` solo al usarla (Sprint 2+).
- `src/lib/events.ts` centraliza el envío autenticado a `POST /v1/eventos`. El registro de eventos requiere consentimiento vigente de interacciones.

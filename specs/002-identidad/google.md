# Entrar con Google: puesta en marcha

Sin estos pasos el botón no aparece y todo lo demás sigue igual.

1. En Google Cloud, crear un proyecto y configurar la pantalla de consentimiento OAuth (nombre «Cuidacola», correo de soporte, ámbitos `openid`, `email`, `profile`).
2. Crear una credencial «ID de cliente de OAuth» de tipo **Aplicación web**.
3. Orígenes autorizados: la dirección de la web (`http://localhost:8080` en local).
4. URI de redireccionamiento autorizados: `<PUBLIC_API_URL>/v1/auth/callback/google` (en local, `http://localhost:3000/v1/auth/callback/google`).
5. Poner `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` en la API y `EXPO_PUBLIC_GOOGLE_SIGN_IN=true` en el `.env`, y reconstruir la web (`docker compose build web`): Expo incrusta esa variable al construir, no al arrancar.

Lo que hace la API:

- Una cuenta nueva nace **sin consentimiento**: no hay fecha de términos ni de mayoría de edad. Todo salvo `GET /v1/me` y `PUT /v1/me/consent` responde 403 `CONSENT_REQUIRED` hasta que da los dos.
- Si ya existe una cuenta con ese correo, se une solo si el correo de esa cuenta está verificado. Si no lo está, el acceso se rechaza y la app indica que primero lo verifique.
- La app abre el navegador del sistema en móvil (esquema `cuidacola://`) y redirige en la web.

Apple (T016b) queda aparte: pide cuenta de Apple Developer.

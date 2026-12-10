# Antes de publicar la app

Lo que falta para tener usuarios reales, además de las pantallas. Una parte ya
está hecha en el código; otra solo la puedes hacer tú, porque necesita tus
cuentas (dominio, Cloudflare, firmas). Base de datos: `docs/09-base-de-datos.md`.

## Resumen

| Tema | Código | Lo que tienes que hacer tú |
| --- | --- | --- |
| Descargar mis datos (RGPD) | Hecho: `export_my_data()` y `exportMyData()` | Aplicar la migración (abajo) |
| Política de privacidad | Borrador: `docs/politica-de-privacidad.md` | Rellenar tus datos y revisarla |
| Acuerdo de datos con Supabase (DPA) | — | Firmarlo en el panel |
| Correo con dominio propio | — | Comprar un dominio y verificarlo en Brevo |
| Protección contra bots (captcha) | Preparado: `requestEmailCode(email, captchaToken)` | Cuenta de Cloudflare y activarlo |
| Dirección de la app real | — | Cambiar «Site URL» al publicar |
| Demo antes de registrarse | Hecho: `startDemo()` | — (faltan sus pantallas) |

## 1. Descargar mis datos (RGPD, artículos 15 y 20)

- **Base de datos:** `public.export_my_data()`
  (`supabase/migrations/20261211100000_exportar_mis_datos.sql`). Devuelve un
  JSON con todo lo de quien llama: perfil, comunidades, sesiones con sus
  respuestas, incidencias, si es revisora y las notas que escribió al revisar
  incidencias de otros (sin el mensaje ni la sesión de esa otra persona). Sin
  cuenta no se puede llamar. Una revisora solo recibe sus incidencias, y en
  ellas no sale quién las revisó (eso es dato de otra persona). Lo prueba
  `07_exportar_mis_datos.test.sql`. Para un historial normal (unas miles de
  respuestas) tarda muy poco; Supabase corta a los 8 s, así que si algún día
  hay cuentas enormes habrá que paginarlo.
- **App:** `exportMyData()` en `session/account.ts`. Primero intenta subir lo
  pendiente, luego pide los datos y devuelve `{ file: { fileName, text },
  unsent }`. El archivo es, por ejemplo, `visu-mis-datos-2026-12-11.json`, con
  el email añadido. `unsent` dice cuántas sesiones siguen en el móvil sin subir
  y no van dentro: la pantalla debe avisar. Sin conexión devuelve `null`.
  Puede tardar hasta unos 40 s, así que la pantalla tiene que mostrar que está
  trabajando. En el perfil irá un botón «Descargar mis datos»; en el móvil se
  comparte el archivo con la hoja de compartir del sistema y en la web se
  descarga. La forma del archivo está en `core/dataExport.ts` (probado
  con Vitest).
- **Falta aplicar la migración** al proyecto real:
  `tools/db/node_modules/.bin/supabase db push --remote` (ver docs/09,
  «Aplicar al proyecto»). Hasta entonces, `exportMyData()` devuelve `null`.

## 2. Política de privacidad

Borrador en `docs/politica-de-privacidad.md`, escrito a partir de lo que la app
guarda de verdad. Rellena lo que va entre corchetes: tu nombre o empresa, NIF,
dirección, email de contacto y días de copias de seguridad. Las tiendas
(App Store y Google Play) piden un enlace público, así que habrá que
publicarla en una web y enlazarla desde la pantalla de acceso y el perfil.

## 3. Acuerdo de tratamiento de datos (DPA) con Supabase

Supabase es encargado del tratamiento y la ley pide un contrato con él. En el
panel: **Organization settings → Legal Documents → DPA**, y se firma ahí
mismo (con PandaDoc). Brevo lo incluye en sus condiciones; descárgalo desde su
web para tenerlo guardado.

## 4. Correo con dominio propio (Brevo)

Ahora los correos salen de una dirección de Brevo, y con muchos usuarios
acabarían en spam. Pasos:

1. Compra un dominio (unos 10 €/año), por ejemplo en Cloudflare, OVH o
   Namecheap.
2. En Brevo: **Senders, Domains & Dedicated IPs → Domains → Add a domain**.
   Te da unos registros DNS para copiar en tu dominio: un código de Brevo,
   DKIM y DMARC (SPF es opcional).
   Brevo comprueba que estén y marca el dominio como verificado.
3. En Brevo, crea un remitente `no-responder@tudominio`.
4. En Supabase: **Authentication → Emails → SMTP Settings → Sender email**,
   pon ese remitente.

## 5. Protección contra bots (captcha)

Sin protección, alguien podría pedir códigos sin parar y gastar los 30 correos
por hora del proyecto, y entonces nadie más podría entrar. Ese límite se puede
subir en **Authentication → Rate Limits** cuando haya más usuarios. Supabase admite
**Cloudflare Turnstile**: es gratis y casi nunca pide nada a la persona.

1. En Cloudflare (cuenta gratis): **Turnstile → Add site**. Te da una
   *site key* (pública) y una *secret key*.
2. En Supabase: **Authentication → Attack Protection → Enable Captcha**,
   proveedor Turnstile, y pega la *secret key*.
3. En `app/.env`: `EXPO_PUBLIC_TURNSTILE_SITE_KEY=…`.
4. Pantalla de acceso: mostrar el widget de Turnstile (en el móvil, dentro de
   un WebView) y pasar su token a `requestEmailCode(email, token)`. Turnstile
   comprueba el dominio: el WebView debe cargar su HTML con un `baseUrl` de un
   dominio que esté en la lista de dominios permitidos del sitio en
   Cloudflare. Añade Cloudflare a la política de privacidad. **Haz el
   paso 2 solo cuando la app ya mande el token**: si no, nadie podrá entrar.

## 6. Dirección de la app real

Con el código por email casi no se usa, pero Supabase la pone en algunos
correos. Al publicar la web o la app: **Authentication → URL Configuration →
Site URL** con la dirección real, y quita `localhost` de «Redirect URLs».

## 7. Demo antes de registrarse

Para ver cómo funciona la app antes de crear la cuenta. Está hecha la
parte de dentro; faltan las pantallas.

- `startDemo()` (`session/store.ts`) crea una práctica de **5 preguntas
  fáciles** (nivel 1, corrección al momento) con especies de todas las
  comunidades (`core/demo.ts`). Devuelve cuántas preguntas hay.
- **No se guarda en ningún sitio:** la sesión es de origen `demo` y
  `saveFinishedSession` la descarta. Si después se crea la cuenta, la demo se
  quita.
- Al terminar, `sessionExit('demo')` lleva a `/acceso` con el botón
  «Crear mi cuenta».

Pantallas (las hace la sesión de las pantallas):

1. En **Acceso**, un botón secundario «Probar sin cuenta» → `startDemo()` y a
   `/quiz`.
2. En `_layout.tsx`, dejar abrir `quiz` y `results` sin cuenta cuando la
   sesión en curso es de origen `demo`. Nada más: el resto de la app sigue
   pidiendo la cuenta.
3. En los resultados de la demo, el texto principal invita a crear la cuenta
   para guardar el progreso. Sin puntos ni niveles.
4. Prueba e2e: sin cuenta, «Probar sin cuenta» → 5 preguntas → resultados →
   «Crear mi cuenta» lleva a Acceso. Comprueba también que no se ha llamado a
   Supabase para guardar nada.

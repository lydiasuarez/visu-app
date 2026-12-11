# Base de datos (Supabase): diseño

Estado: **diseño, migraciones e integración interna listos y probados. Faltan
las pantallas de acceso y de perfil** (ver «Integración en la app»).

## En dos frases

- El **catálogo** (especies, temas, comunidades, fotos y confusiones) está en
  la base de datos con los **mismos ids** que en `catalog/`. Lo lee cualquiera
  y solo lo cambian los revisores.
- Lo de **cada usuario** (comunidades elegidas, sesiones, respuestas e
  incidencias) solo lo ve y lo toca ese usuario. Al borrar la cuenta
  desaparece todo de golpe.

La app sigue funcionando **sin conexión**: el catálogo va dentro de la app,
y la base de datos solo sirve para recibir novedades y guardar lo del usuario
en la nube.

## Decisiones

| Decisión | Por qué |
| --- | --- |
| Supabase (PostgreSQL + Auth + Storage), región Irlanda `eu-west-1` | Proyecto ya creado. Datos dentro de la UE (RGPD). Se pensó en París, pero Irlanda cumple igual y la región no se puede cambiar sin recrear el proyecto. |
| Ids de texto estables (`cestum-veneris`, `andalucia`) como claves | Son los mismos que en el JSON y en la app: no hay que traducir nada. |
| Las especies y las fotos no se borran: se **retiran** (`published = false`) | Las respuestas antiguas de los usuarios siguen apuntando a algo que existe. |
| Taxonomía, procedencias y problemas en columnas `jsonb` | Tienen la misma forma que en `catalog/schema/catalog.schema.json`. No se buscan por dentro, así que no hace falta partirlas en tablas. |
| El móvil crea el id de cada sesión (uuid) | Una sesión hecha sin conexión se sube más tarde sin duplicarse. |
| Se guarda lo mínimo del usuario | Ni nombre ni email en nuestras tablas (el email lo guarda Auth). **Nada de XP, puntos ni niveles.** |
| Revisores en una tabla aparte (`reviewers`) que solo cambia el administrador | Nadie puede nombrarse revisor desde la app. |

## Tablas

### Catálogo (`supabase/migrations/…_catalogo.sql`)

| Tabla | Qué guarda | Clave | Equivale en `catalog/` |
| --- | --- | --- | --- |
| `regions` | Comunidades | `id` | `regions.json` |
| `topics` | Temas en árbol (`parent_id` → otro tema) | `id` | `topics.json` (`order` → `sort_order`) |
| `items` | Especies (y en el futuro rocas, minerales, fósiles) | `id` | `items.json` (`answer.*` → `answer_name`, `answer_genus`, `answer_epithet`) |
| `item_topics` | Temas de cada especie, con su orden | `item_id` + `topic_id` | `topic_ids` |
| `item_regions` | Comunidades de cada especie | `item_id` + `region_id` | `regions` |
| `images` | Fotos: datos y ruta del archivo | `id` | `images.json` (+ `position` = orden en `image_ids`) |
| `confusions` / `confusion_items` | Especies que se confunden | `id` / `confusion_id` + `item_id` | `confusions.json` |
| `catalog_releases` | Una fila por publicación (versión, fecha y quién; esto último solo lo ve el administrador) | `version` | — |

### Usuario

| Tabla | Qué guarda | Clave |
| --- | --- | --- |
| `profiles` | Una fila por cuenta (se crea sola al registrarse). Para futuras preferencias. | `id` = id del usuario |
| `user_regions` | Comunidades a las que se presenta | `user_id` + `region_id` |
| `practice_sessions` | Cada sesión terminada: origen (práctica o reto del día), nivel, corrección, tema, comunidades, nº de preguntas, inicio y fin. No se modifica después. | `id` (uuid del móvil) |
| `answers` | Cada respuesta: especie, foto, opciones mostradas, qué eligió o escribió, si acertó y cuánto tardó. Solo se añaden; no se cambian. | `id`; única por `session_id` + `position` |
| `reports` | Incidencias: especie, foto, tipo, texto, estado (abierta, aceptada, rechazada, corregida) y nota del revisor | `id` |
| `reviewers` | Quién es revisor | `user_id` |

Todas las tablas de usuario apuntan a `auth.users` con **borrado en cascada**.
Una respuesta solo puede ir en una sesión **del mismo usuario** (clave ajena
doble `session_id` + `user_id`).

### Índices

Además de las claves primarias, hay un índice en cada columna por la que se
filtra o se une:
`topics(parent_id)`, `item_topics(topic_id)`, `item_regions(region_id)`,
`images(item_id, position)`, `confusion_items(item_id)`,
`practice_sessions(user_id, started_at)`, `answers(user_id, item_id)`,
`reports(user_id, created_at)`, `reports(item_id)` y uno parcial con las
incidencias abiertas (lo que verá el panel del revisor).

## Seguridad por fila (RLS)

Cada petición llega como **anon** (sin cuenta) o como **authenticated** (con
cuenta, y `auth.uid()` es su id). En cada tabla primero se quitan todos los
permisos y luego se da solo lo necesario. Además, cada política dice a qué
rol se aplica.

| | Sin cuenta | Usuario | Revisor |
| --- | --- | --- | --- |
| Catálogo | Leer lo publicado | Leer lo publicado | Leer todo; añadir y modificar. Las especies y fotos no se borran. |
| Perfil, comunidades, sesiones, respuestas | Nada | Solo lo suyo. Las respuestas no se modifican. | Igual que un usuario |
| Incidencias | Nada | Crear (siempre «abierta»), ver las suyas y retirarlas mientras estén abiertas | Ver todas; cambiar **solo** el estado y su nota, firmando con su propio id |
| `get_catalog` (todo el catálogo de una vez) | Sí | Sí | Sí (también lo retirado) |
| `publish_catalog` | No | No | Sí |
| `delete_my_account` | No | Sí (solo su cuenta) | Sí (solo su cuenta) |
| `set_my_regions` (sus comunidades, en una operación) | No | Sí (solo las suyas) | Sí (solo las suyas) |
| Fotos en Storage | Descargar | Descargar | Descargar (se suben con la CLI) |

**Límites contra el abuso** (para no llenar los 500 MB del plan gratis):
listas y textos con tamaño máximo, como mucho 200 sesiones al día (de hasta
200 respuestas cada una) y 20 incidencias al día por usuario.

Las funciones con permisos especiales (`security definer`) fijan
`search_path` vacío, y las de ayuda viven en el esquema `private`, que la API
no expone.

## Borrar la cuenta (RGPD, derecho de supresión)

La app llama a `delete_my_account()`. Esta función borra la fila del usuario
en `auth.users` y la base de datos borra **en cascada** su perfil, sus
comunidades, sus sesiones (y con ellas sus respuestas), sus incidencias, su
permiso de revisor y sus inicios de sesión. Si revisó incidencias de otros,
en esas solo se borra quién las revisó. El catálogo y los datos de otros
usuarios no se tocan (lo comprueba `06_borrar_cuenta.test.sql`).

Ojo con dos cosas:

- El token de acceso que ya tenía el móvil sigue valiendo hasta que caduca
  (por defecto, 1 hora), aunque ya no queden datos que leer. Tras borrar, la
  app cierra la sesión y borra lo guardado en el móvil.
- Supabase no deja borrar a un usuario que es dueño de archivos de Storage.
  Por eso **nadie sube archivos desde la app** (no hay permisos para ello):
  las fotos del catálogo se suben con la CLI o la clave secreta, sin dueño.
- Supabase guarda registros técnicos (IP, intentos de inicio de sesión) que no
  dependen de estas tablas. Hay que mencionarlos en la política de privacidad.

Para descargar los datos (derecho de acceso y portabilidad) está
`export_my_data()`: ver `docs/10-antes-de-publicar.md`.

## Publicar el catálogo desde `catalog/`

Todo pasa por una función: `publish_catalog(catálogo)`. Recibe el catálogo
entero, con la misma forma que `catalog/*.json` juntos, y:

1. añade o actualiza comunidades, temas, especies, fotos y confusiones;
2. retira las especies y fotos que ya no vienen;
3. rehace los temas y comunidades de cada especie y las confusiones;
4. guarda una fila en `catalog_releases` y devuelve la versión nueva.

Es «todo o nada»: si algo falla, no cambia nada. Y se puede repetir sin
problema.

```bash
# En local: seed.sql = el catálogo de catalog/ (lo carga `supabase db reset`)
cd tools/db && npm install && npm run catalog-sql

# En el proyecto real (cuando lo decidas):
node tools/db/build-catalog-sql.mjs --out /tmp/publicar.sql
psql "$SUPABASE_DB_URL" -f /tmp/publicar.sql
# Fotos nuevas al bucket público catalog-images (misma ruta que `file`):
supabase storage cp -r catalog/images ss:///catalog-images/images --experimental
```

## Sin conexión y sincronización

**Catálogo: lo empaquetado manda hasta que llegue algo más nuevo.**

1. Al arrancar se usa el último catálogo descargado o, si no hay ninguno, el
   que va dentro de la app. Funciona sin red desde el primer momento.
2. Con red, se pide solo la última versión (`catalog_releases`, una fila
   pequeña). Si es la misma que ya tiene, no se descarga nada más.
3. Si hay una versión nueva, se pide `get_catalog()`: todo el catálogo en una
   sola respuesta (unos 100 KB). Así nunca llega un catálogo a medio publicar.
   Se monta con `catalogFromRows` (`app/src/core/dbCatalog.ts`) y se guarda
   en el móvil para la próxima vez.
4. Fotos: las de la app ya están dentro. Solo se descargan las **nuevas**, una
   vez, desde el bucket público, y se guardan en el móvil. Así se gasta muy
   poco tráfico.

**Datos del usuario: primero en el móvil y luego en la nube.**

- Todo se guarda primero en el móvil, como hoy. Las sesiones terminadas van a
  una cola de pendientes.
- Con cuenta y red, la cola se sube: la sesión con `on conflict do nothing` y
  sus respuestas con `on conflict (session_id, position) do nothing`. Si se
  corta a medias, se reintenta sin duplicar nada. Lo que se sube bien sale de
  la cola. Las filas se montan con `sessionToRows`
  (`app/src/core/dbSession.ts`), que ya respeta los límites de la base de
  datos.
- Si la base de datos rechaza una fila por un dato imposible (códigos 23503
  o 23514, p. ej. una especie que aún no está publicada), esa sesión se aparta
  y no se reintenta, para que no atasque la cola. Por eso hay que **publicar el
  catálogo antes de sacar una versión nueva de la app** con especies nuevas.
- Comunidades: al iniciar sesión se leen de la nube; si allí no hay ninguna,
  se suben las del móvil. Después, cada cambio se guarda en los dos sitios.

## Coste (plan gratis)

Límites aproximados del plan gratis (compruébalos en supabase.com/pricing):
500 MB de base de datos, 1 GB en Storage y 5 GB de tráfico al mes. Además, el
proyecto se **pausa tras una semana sin uso**: se reactiva desde el panel.

- Catálogo: unos cientos de KB. Las fotos (9 MB) van en la app, y el bucket
  limita cada foto a 2 MB y a JPEG, PNG o WebP.
- La consulta de versión es diminuta y el catálogo solo se descarga cuando
  cambia.
- Cada respuesta ocupa unos 200 bytes. 100 usuarios × 2000 respuestas son
  unos 40 MB. Si algún día crece mucho, se puede resumir lo antiguo.
- **Email:** el envío de correo que trae Supabase solo llega a los miembros
  del equipo del proyecto y con muy pocos envíos por hora. Para usuarios reales
  hace falta un SMTP propio (Resend o Brevo tienen plan gratis). También
  conviene activar el captcha de Auth (Turnstile o hCaptcha) contra los
  registros masivos.
- **Copias de seguridad:** el plan gratis no deja descargarlas. Conviene hacer
  un `pg_dump` de vez en cuando.

## Pruebas

| Qué | Dónde | Cómo |
| --- | --- | --- |
| Seguridad por fila, publicación, cupos, borrado de cuenta y descarga de datos (pgTAP, 103 comprobaciones) | `supabase/tests/database/*.test.sql` | Sin Docker: `cd tools/db && npm install && npm test` (PGlite, PostgreSQL en memoria). Con Docker: `supabase start && supabase test db`. |
| Filas ↔ tipos de la app | `app/src/core/__tests__/dbCatalog.test.ts`, `dbSession.test.ts` | `cd app && npm test` |

`tools/db/supabase-shim.sql` imita lo mínimo de Supabase (roles, permisos por
defecto, `auth.users`, `auth.uid()`, `storage`) para que las mismas pruebas
funcionen en PGlite. No es Supabase de verdad, así que también se pasan contra
el proyecto real, sin Docker:

```bash
cd tools/db && SUPABASE_ACCESS_TOKEN=… npm run test:remote
```

Cada prueba termina con un error a propósito que trae el recuento, y ese error
deshace todo: no queda nada guardado. Solo hay un efecto: cada pasada gasta dos
números de versión del catálogo (las secuencias no vuelven atrás), así que la
próxima publicación real puede saltar de la 1 a, por ejemplo, la 9. Para la app
no importa: solo mira si la versión es mayor que la suya. Es el proyecto de
producción, así que se pasan solo con permiso.

**10/12/2026:** las 89 comprobaciones pasan en el proyecto real (Irlanda). Después
se comprobó que no quedaba nada: 0 usuarios, sesiones, incidencias y revisores.

**11/12/2026:** las 103 pasan en el proyecto real, ya con usuarios de verdad.
Por eso las pruebas solo miran y crean datos de sus usuarios de prueba (ids
`aaaaaaaa-…`), nunca cuentan el total de una tabla de usuario. Los datos
reales quedaron iguales antes y después.

## Integración en la app (hecha por dentro; faltan las pantallas)

Aprobada el 10/12/2026: cuenta **obligatoria**, acceso con **código por
email**, catálogo que se actualiza solo y sesiones que se suben solas. Las
pantallas actuales no han cambiado.

| Archivo | Qué hace |
| --- | --- |
| `session/remote.ts` | Lo único que habla con Supabase. Sin `EXPO_PUBLIC_SUPABASE_*` no hace nada y la app funciona en local, como en las pruebas. |
| `session/cloud.ts` | Copia del catálogo en el móvil, descarga de versiones nuevas, cola de sesiones pendientes y comunidades de la cuenta. |
| `session/account.ts` | `requestEmailCode`, `confirmEmailCode`, `uploadPending`, `signOut`, `deleteAccount`, `exportMyData` y `useAccount`. |
| `session/sync.ts` | Qué hacer al arrancar, al entrar o salir de la cuenta y al terminar una sesión. |
| `session/store.ts` | Al arrancar lee también la sesión de la cuenta y el catálogo guardado; al terminar una sesión la pone en la cola. |
| `core/bundled.ts` | `replaceCatalog()` y fotos nuevas por URL (`expo-image` las guarda en el móvil). |
| `core/sync.ts` | Las reglas, probadas con Vitest: cola, qué errores no se reintentan, comunidades al entrar y si un catálogo descargado se puede usar. |

Cómo funciona:

- **Al abrir la app** todo se lee del móvil, sin esperar a la red: las
  comunidades, la cuenta y el último catálogo descargado (o el empaquetado).
  Una copia descargada con una versión anterior de la app no se usa: la
  primera vez tras actualizar, el catálogo se vuelve a descargar (unos 100 KB).
- El catálogo nunca va hacia atrás: solo se descarga una versión mayor que
  la que se tiene. Como el catálogo empaquetado no lleva número de versión,
  **hay que publicar el catálogo en la base de datos antes de sacar una
  versión nueva de la app** (si no, la primera descarga podría traer uno más
  antiguo que el que lleva la app).
- En segundo plano se mira si hay una versión nueva del catálogo. Si la hay,
  se descargan también sus fotos nuevas, para poder verlas luego sin conexión.
  Si no hay ninguna sesión en curso se pone en uso; si la hay, se usará la
  próxima vez que se abra la app.
- **Al terminar una sesión** (todas las preguntas respondidas) se guarda en
  la cola del móvil, marcada con la cuenta con la que se hizo, y se sube. Lo
  pendiente se vuelve a intentar al abrir la app o al iniciar sesión.
- **Nunca se sube nada a nombre de otra persona:** si en el móvil quedara
  algo de otra cuenta, se descarta.
- Las operaciones sobre la cola van en fila, una detrás de otra, para que no
  se pierda ninguna sesión. Cada petición tiene un tiempo máximo (15 s), así
  que una red colgada no bloquea nada. Una sesión que falla 20 veces seguidas
  por algo pasajero se descarta, para no atascar la cola.
- **Comunidades:** cada cambio se guarda en el móvil y en la cuenta, en una
  sola operación (`set_my_regions`). Si no se puede subir, queda pendiente y
  se reintenta. Al iniciar sesión mandan las de la cuenta.
- **Cerrar sesión:** `uploadPending()` intenta subir lo pendiente (como mucho
  8 segundos) y dice cuántas sesiones quedan sin subir, para que la pantalla
  avise. Después, `signOut()` borra al momento lo del usuario del móvil y
  avisa a Supabase en segundo plano (sin red, eso puede tardar).
- **Si la sesión de la cuenta termina sin pedirlo** (caducada, o la cuenta
  borrada desde otro móvil): se quita lo del usuario y vuelve a pedirse el
  acceso. Lo pendiente se guarda, y solo se subirá si vuelve a entrar esa
  misma cuenta.
- **Borrar la cuenta** necesita conexión. Si no la hay, devuelve `false` y no
  se borra nada.
- En las pruebas de extremo a extremo, Supabase queda desactivado
  (`playwright.config.ts`): nunca tocan la base de datos real. Ojo: si ya hay
  un Expo abierto en el puerto de las pruebas que se arrancó a mano con
  `app/.env`, Playwright lo reutiliza y ese sí estaría conectado. Ciérralo
  antes, o usa otro puerto con `E2E_PORT`.

### Pantallas pendientes (para la sesión de las pantallas)

Van en `src/app/`, así que las hará la otra sesión, o yo cuando termine. Todo
lo que necesitan ya existe en `session/account.ts`:

1. **Acceso** (cuando `useAccount()` da `enabled && !signedIn`, y solo con
   `useReady()`): la raíz lleva a esta pantalla en lugar de a la app.
   - Paso 1: campo de email y botón «Enviarme un código» →
     `requestEmailCode(email)`.
   - Paso 2: campo para el código de 6 cifras y botón «Entrar» →
     `confirmEmailCode(email, código)`.
   - Si `{ ok: false }`, mostrar un error en español. Al acertar, `useAccount()`
     cambia solo y la raíz deja pasar.
2. **Perfil:** mostrar el email, y los botones «Cerrar sesión» y «Borrar mi
   cuenta».
   - Cerrar sesión: primero `uploadPending()`. Si quedan sesiones sin subir
     (sin conexión), avisar: «Tienes N sesiones sin guardar en la nube. Si
     cierras la sesión se perderán». Si confirma, `signOut()`.
   - Antes de borrar, una confirmación clara: «Se borrarán tu cuenta y todo tu
     historial. No se puede deshacer».
   - `deleteAccount()`: si devuelve `false`, avisar de que hace falta
     conexión.
3. **Pruebas de extremo a extremo:** con Supabase desactivado, la app debe
   seguir entrando sin acceso, como hoy. El flujo de acceso se probará
   simulando las respuestas del servidor.

### Configurar el email en Supabase (panel)

- **Authentication → Email Templates:** en **Magic Link** (cuentas que ya
  existen) y en **Confirm signup** (cuentas nuevas), incluir el código con
  `{{ .Token }}`. Si no, el correo solo trae un enlace y desde el móvil no se
  puede entrar. El código va **en el asunto y al principio del texto**: así el
  móvil (iOS y Android) lo propone solo al escribirlo. Asunto de las dos:
  `Tu código de VISU: {{ .Token }}`. Primera línea del texto:
  `<p>Tu código de VISU: <strong>{{ .Token }}</strong></p>`.
- **Authentication → Sign In / Providers → Email:** «Email OTP Length» = **6**
  (la app pide 6 cifras; Supabase trae 8) y «Email OTP Expiration» = 600
  segundos (10 minutos).
- **Authentication → URL Configuration:** «Site URL» = `http://localhost:8081`
  mientras se prueba en la web (Supabase trae `localhost:3000`, que no existe)
  y en «Redirect URLs» `visu://**` y `http://localhost:8081/**`.
- **Authentication → Emails → SMTP Settings:** un SMTP propio (Resend o Brevo, ver
  «Coste»). Sin él, solo te llegarán códigos a ti.

## Aplicar al proyecto de Supabase

**Hecho el 10/12/2026** en `visu_project` (Irlanda, PostgreSQL 17): las 10
migraciones, el catálogo (versión 1: 62 especies) y las 78 fotos en el bucket
`catalog-images`. Comprobado con la clave pública: sin cuenta se lee el
catálogo y todo lo demás se rechaza.

Para repetirlo, por ejemplo con migraciones nuevas, la CLI va en `tools/db`
y usa la clave de acceso guardada en `app/.env`:

```bash
export SUPABASE_ACCESS_TOKEN=…            # clave de acceso (sbp_…), nunca en git
CLI=tools/db/node_modules/.bin/supabase
$CLI link --project-ref qriddmyhuqhuxopqfaey
$CLI db push --remote --dry-run           # ensayo: qué se aplicaría
node tools/db/build-catalog-sql.mjs && $CLI db push --remote --include-seed
$CLI storage cp -r catalog/images ss:///catalog-images/images --remote --experimental
```

### Antes, en la versión inicial (referencia)

En tu ordenador, con la CLI de Supabase instalada, desde la raíz del repositorio:

```bash
supabase login                              # abre el navegador
supabase link --project-ref <ref>           # <ref>: Project Settings → General
supabase db push                            # aplica supabase/migrations/
node tools/db/build-catalog-sql.mjs --out /tmp/publicar.sql
psql "$SUPABASE_DB_URL" -f /tmp/publicar.sql   # carga el catálogo
```

Si puedes, antes pasa `supabase test db` con Docker.

## Pendiente

Decidido el 10/12/2026: acceso con código por email, cuenta obligatoria e
integración aprobada. El SMTP (Brevo) y las plantillas del email ya están
configurados.

Lo que falta antes de publicar (descarga de datos, política de privacidad,
DPA, dominio del correo, captcha, dirección de la app y la demo antes de
registrarse) está en **`docs/10-antes-de-publicar.md`**.

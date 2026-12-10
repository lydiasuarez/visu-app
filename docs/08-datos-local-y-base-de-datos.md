# Datos: hoy en local, mañana en una base de datos

Ahora todo funciona sin servidor, pero **todo lo que guarda o lee la app tiene
que poder pasar a una base de datos** sin rehacer las pantallas.

## Hoy

| Datos | Dónde están hoy | Único punto de acceso |
| --- | --- | --- |
| Catálogo (especies, temas, comunidades, fotos) | JSON en `catalog/`, empaquetado con la app | `app/src/core/bundled.ts` (`getCatalog`, `getImageSource`) |
| Lo que elige el usuario (comunidades) | En el dispositivo (AsyncStorage, `visu.regionIds`) | `app/src/session/store.ts` (`loadSaved`, `setRegions`) |
| Sesión de práctica en curso | Solo en memoria (no se guarda) | `app/src/session/store.ts` |

El modelo de cada dato (ids estables, campos) está en `docs/05-modelo-datos.md`
y los esquemas en `catalog/schema/`: son los que tendrá la base de datos.

## Reglas para que el cambio sea fácil

1. Las pantallas y componentes **nunca** leen JSON, AsyncStorage ni red
   directamente: solo usan `core/` y `session/store.ts`. Lo comprueba
   `app/src/__tests__/data-access.test.ts`.
2. Todo dato nuevo que haya que guardar (p. ej. incidencias del revisor) se
   añade al store con funciones con nombre (`guardarX`, `cargarX`), no
   escribiendo en el almacenamiento desde la pantalla.
3. Ids estables y legibles (`cestum-veneris`, `andalucia`): sirven tal cual
   como claves en la base de datos.
4. La lógica sigue en `core/`, en TypeScript puro y sin depender de dónde
   vengan los datos.

## Cuando llegue la base de datos

- Se sustituye el interior de `bundled.ts` y `store.ts` por llamadas al
  servidor (con copia local para usar la app sin conexión).
- `getCatalog()` hoy es síncrono; al pasar a servidor se cargará al arrancar,
  igual que ya se hace con las comunidades guardadas (`loadSaved`), de modo
  que las pantallas no cambian.
- Base de datos elegida: Supabase (región Irlanda, UE), con cuentas de usuario.
  Diseño, migraciones y propuesta de integración en
  `docs/09-base-de-datos.md`.

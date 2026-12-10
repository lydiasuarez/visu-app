# VISU — normas del proyecto

App móvil (Expo / React Native, carpeta `app/`) para opositores que entrenan la identificación visual de especies. Prioridad: **móvil**.

## Reutilizar siempre

- Antes de escribir código nuevo, busca si ya existe algo que lo haga o que se pueda ampliar:
  - Lógica de negocio: `app/src/core/` (catálogo, sesiones, distractores, explicaciones).
  - Estado: `app/src/session/store.ts`.
  - Componentes de interfaz: `app/src/components/` (`Screen`, `Button`, `OptionButton`, `Chip`, `QuizPhoto`, `FeedbackPanel`…).
  - Colores, espaciados, radios y fuentes: `app/src/theme.ts`. No escribas colores ni tamaños a mano en las pantallas.
- **Colores:** antes de crear o cambiar cualquier pantalla o componente, lee `docs/paletas.md` (paleta en uso, reglas de uso y paletas ya descartadas). Los colores solo se definen en `theme.ts` y se importan de ahí (`colors.*`); lo comprueba `app/src/__tests__/colors.test.ts`. Un color nuevo se añade a `theme.ts` y a la tabla de `docs/paletas.md`.
- Prefiere **ampliar** un componente existente (una prop o variante nueva) antes que crear otro parecido.
- Si un trozo de código se repite en dos sitios, extráelo a un componente o función compartida.
- La lógica va en `core/` (TypeScript puro, sin React Native) para poder probarla; las pantallas de `src/app/` solo la usan.
- **Datos:** hoy todo es local, pero en el futuro irá a una base de datos. Las pantallas nunca leen JSON, almacenamiento ni red directamente: solo `core/` (catálogo, vía `core/bundled.ts`) y `session/store.ts` (lo que guarda el usuario). Ver `docs/08-datos-local-y-base-de-datos.md`.
- **Sin experiencia (XP), puntos, niveles de usuario ni progreso inventado** en la app.

## Pruebas obligatorias

Toda funcionalidad nueva o cambio de comportamiento lleva sus pruebas en el mismo cambio:

- **Lógica** (`app/src/core/`): test unitario con Vitest en `app/src/core/__tests__/*.test.ts`.
- **Pantallas y flujos de usuario**: prueba de extremo a extremo con Playwright en `app/e2e/*.spec.ts`, con viewport de móvil.
- Al corregir un fallo, añade primero una prueba que lo reproduzca.

Comandos (desde `app/`):

```bash
npm test            # Vitest (lógica)
npm run test:e2e    # Playwright (arranca su propio Expo web en el puerto 8082)
npm run test:all    # todo
npx tsc --noEmit    # tipos
npx expo lint       # lint
```

No des una tarea por terminada sin que pasen tipos, lint y todas las pruebas.

## Otras normas

- Sigue también `app/AGENTS.md` (Expo cambia mucho entre versiones: consulta la documentación de la versión instalada).
- Textos de la interfaz en español. Nombres científicos siempre en cursiva.
- Accesibilidad: contraste mínimo WCAG AA (4,5:1) y zonas táctiles de al menos 48 px.

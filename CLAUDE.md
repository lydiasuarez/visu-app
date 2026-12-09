# VISU — normas del proyecto

App móvil (Expo / React Native, carpeta `app/`) para opositores que entrenan la identificación visual de especies. Prioridad: **móvil**.

## Reutilizar siempre

- Antes de escribir código nuevo, busca si ya existe algo que lo haga o que se pueda ampliar:
  - Lógica de negocio: `app/src/core/` (catálogo, sesiones, distractores, explicaciones).
  - Estado: `app/src/session/store.ts`.
  - Componentes de interfaz: `app/src/components/` (`Screen`, `Button`, `OptionButton`, `Chip`, `QuizPhoto`, `FeedbackPanel`…).
  - Colores, espaciados, radios y fuentes: `app/src/theme.ts`. No escribas colores ni tamaños a mano en las pantallas.
- Prefiere **ampliar** un componente existente (una prop o variante nueva) antes que crear otro parecido.
- Si un trozo de código se repite en dos sitios, extráelo a un componente o función compartida.
- La lógica va en `core/` (TypeScript puro, sin React Native) para poder probarla; las pantallas de `src/app/` solo la usan.

## Pruebas obligatorias

Toda funcionalidad nueva o cambio de comportamiento lleva sus pruebas en el mismo cambio:

- **Lógica** (`app/src/core/`): test unitario con Vitest en `app/src/core/__tests__/*.test.ts`.
- **Pantallas y flujos de usuario**: prueba de extremo a extremo con Playwright en `app/e2e/*.spec.ts`, con viewport de móvil.
- Al corregir un fallo, añade primero una prueba que lo reproduzca.

Comandos (desde `app/`):

```bash
npm test            # Vitest (lógica)
npm run test:e2e    # Playwright (arranca Expo web solo si no está ya en marcha)
npm run test:all    # todo
npx tsc --noEmit    # tipos
npx expo lint       # lint
```

No des una tarea por terminada sin que pasen tipos, lint y todas las pruebas.

## Otras normas

- Sigue también `app/AGENTS.md` (Expo cambia mucho entre versiones: consulta la documentación de la versión instalada).
- Textos de la interfaz en español. Nombres científicos siempre en cursiva.
- Accesibilidad: contraste mínimo WCAG AA (4,5:1) y zonas táctiles de al menos 48 px.

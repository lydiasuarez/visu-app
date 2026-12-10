# Paletas de VISU

**Léelo antes de crear o cambiar cualquier pantalla o componente.**

- La única fuente de colores es `app/src/theme.ts` (`colors`). En pantallas y
  componentes se importan de ahí: `colors.primary`, `colors.accentSoft`…
  Nunca se escribe un color a mano (`#…`, `rgb(…)`, `'white'`); lo comprueba
  `app/src/__tests__/colors.test.ts`. La única palabra permitida es
  `'transparent'`.
- Si hace falta un color nuevo, se añade a `theme.ts` con un nombre que diga
  para qué sirve, se apunta en la tabla de abajo y, si lleva texto encima, se
  añade su pareja a `app/src/__tests__/theme.test.ts` (contraste WCAG AA, 4,5:1).
- Origen del estilo: Figma Make "Diseñar app VISU" (estilo *soft*: Fredoka +
  Nunito, tarjetas blancas con sombra sólida inferior).

## Paleta en uso: «Verde C + rosa bebé» (elegida por la usuaria, dic. 2026)

Verde como color principal, rosa bebé para lo destacado, lila para los logros
(resumen de práctica; el rosa allí parecía un error) y amarillo mantequilla para
Premium y avisos, sobre un fondo gris muy claro y neutro.

| Token | Color | Para qué |
| --- | --- | --- |
| `background` | `#F6F7F6` | Fondo de las pantallas (neutro, sin tono crema) |
| `surface` | `#FFFFFF` | Tarjetas, opciones, barra de pestañas |
| `text` | `#35443C` | Texto principal |
| `textMuted` | `#5F6D66` | Texto secundario, etiquetas, detalles |
| `border` | `#E1E5E2` | Bordes de tarjetas |
| `shadow` | `#DADFDB` | Sombra sólida bajo tarjetas |
| `primary` | `#477B61` | Botón principal, elementos activos |
| `primaryText` | `#FFFFFF` | Texto sobre `primary` |
| `primaryShadow` | `#2F5A44` | Sombra sólida del botón principal |
| `primaryInk` | `#3F7458` | Verde para texto (enlaces, títulos pequeños, iconos activos) |
| `primarySoft` | `#E7F5EB` | Fondo verde suave (elegido, chips) |
| `primaryBorder` | `#A9CBB8` | Borde verde suave |
| `correct` | `#3F7458` | Acierto (texto e icono) |
| `correctSoft` | `#E4F5E9` | Fondo de la opción acertada |
| `correctBorder` | `#69A885` | Borde de la opción acertada |
| `wrong` | `#B04A4E` | Fallo (texto e icono) |
| `wrongSoft` | `#FFF0EF` | Fondo de la opción fallada |
| `wrongBorder` | `#D46A6D` | Borde de la opción fallada |
| `accent` | `#F4B8CB` | Rosa bebé: reto del día, comunidad, destacados |
| `accentInk` | `#A8476D` | Texto rosa (sobre `accentSoft` o blanco) |
| `accentSoft` | `#FDEEF3` | Fondo rosa suave |
| `lilac` | `#CFC4EF` | Lila: sombra del icono de logros (práctica completada) |
| `lilacInk` | `#6A55A8` | Texto lila (sobre `lilacSoft` o el fondo) |
| `lilacSoft` | `#EFEBFA` | Fondo lila suave |
| `warm` | `#F8E7A8` | Amarillo mantequilla: Premium y avisos |
| `warmInk` | `#7D5F00` | Texto amarillo oscuro (sobre `warmSoft`) |
| `warmSoft` | `#FDF7DF` | Fondo amarillo suave |
| `warmBorder` | `#EFD98A` | Borde amarillo |
| `disabled` | `#9AA39E` | Solo controles desactivados |
| `disabledSoft` | `#EEF1EF` | Fondo de controles desactivados |
| `photoBackground` | `#0E1114` | Fondo detrás de las fotos |
| `scrim` | `rgba(14, 17, 20, 0.45)` | Velo oscuro sobre fotos (solo para texto grande o iconos) |
| `scrimStrong` | `rgba(36, 58, 49, 0.8)` | Velo verde muy oscuro detrás de texto pequeño sobre foto (AA aunque la foto sea blanca) |
| `frameShadow` | `rgba(20, 32, 43, 0.18)` | Sombra del marco de "móvil" en la web |
| `outside` | `#DCE1E6` | Fondo alrededor del "móvil" en la web |

### Reglas de uso

- **Acierto verde y fallo rojo no cambian nunca de significado**, aunque cambie
  el color principal.
- Para texto de color se usan siempre los `*Ink` (o `correct`/`wrong`): los
  colores claros (`accent`, `warm`, `*Soft`, `*Border`) son solo fondos y bordes.
- Texto blanco sobre foto: siempre con un velo detrás, nunca directamente sobre
  la foto. Texto pequeño: `scrimStrong` (o degradado hacia `photoBackground`);
  `scrim` solo para texto grande o iconos.
- Los nombres científicos van en cursiva (`fonts.italic`), no en otro color.

## Paletas probadas y descartadas (no usar)

Se probaron en la vista previa `/design` (ya borrada) antes de elegir la actual.

| Paleta | Colores clave | Por qué se descartó |
| --- | --- | --- |
| A · Pastel original (Figma tal cual) | fondo `#FFFAF1`, verde `#69A885`, rosa `#E58FAE`, naranja `#F09A55` | Fondo crema amarillento; textos y botones sin el contraste mínimo |
| B · Pastel accesible | como A con verde `#477B61`, texto `#5F6D66` | Mantiene el fondo crema, que no gustó |
| C · Accesible neutro | como B con fondo `#F6F7F6` | Base de la elegida (le faltaban los acentos) |
| Verde + rosa | C + rosa `#E58FAE` + naranja `#F09A55` | Se eligió la variante con rosa bebé y amarillo mantequilla |
| Solo verde | C sin acentos | Solo para comparar; no elegida |
| Azul petróleo | `#1F5F7A` | Demasiado fría |
| Azul | `#2F5FA7` | No elegida |
| Terracota | `#B04E32` | No elegida (además, muy cerca del rojo de fallo) |
| Violeta, Lavanda, Malva, Ciruela, Índigo | `#7448A0`, `#C8B6F0`, `#8E5578`, `#8A3F6E`, `#4B50A8` | Morado/lavanda como principal no gustó |
| Lavender dream | lavanda `#A995E8` + rosa bebé + amarillo, fondo `#F9F5F1` | Lavanda como principal; de aquí salen el rosa bebé y el amarillo |
| Verde pastel | `#9ED3B4` con texto oscuro | Botones con texto negro; poco contraste |
| Verde salvia | `#4A8063` | Rechazada por la usuaria |
| Verde hoja | `#2A855A` | Rechazada por la usuaria |
| Verde menta | `#1F8660` | Rechazada por la usuaria |

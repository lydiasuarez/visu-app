/**
 * Colores, espaciados, radios, sombras y fuentes compartidos por toda la
 * interfaz. Paleta "Verde C + rosa bebé": verde como color principal, rosa
 * bebé para lo destacado y amarillo mantequilla para Premium y avisos.
 *
 * Antes de tocar colores, ver docs/paletas.md (paleta en uso, reglas y
 * paletas ya descartadas). Ningún otro archivo escribe colores a mano.
 *
 * Los colores `*Ink` son las versiones oscuras para usar como texto (cumplen
 * WCAG AA, 4,5:1, sobre su fondo; ver src/__tests__/theme.test.ts).
 */
const primaryInk = '#3F7458';

export const colors = {
  background: '#F6F7F6',
  surface: '#FFFFFF',
  text: '#35443C',
  textMuted: '#5F6D66',
  border: '#E1E5E2',
  /** Sombra sólida bajo tarjetas y opciones. */
  shadow: '#DADFDB',

  primary: '#477B61',
  /** Texto sobre `primary`. */
  primaryText: '#FFFFFF',
  primaryShadow: '#2F5A44',
  primaryInk,
  primarySoft: '#E7F5EB',
  primaryBorder: '#A9CBB8',

  correct: primaryInk,
  correctSoft: '#E4F5E9',
  correctBorder: '#69A885',
  wrong: '#B04A4E',
  wrongSoft: '#FFF0EF',
  wrongBorder: '#D46A6D',

  /** Rosa bebé: reto del día, región, destacados. */
  accent: '#F4B8CB',
  accentInk: '#A8476D',
  accentSoft: '#FDEEF3',
  /** Lila: logros (práctica completada). */
  lilac: '#CFC4EF',
  lilacInk: '#6A55A8',
  lilacSoft: '#EFEBFA',
  /** Amarillo mantequilla: Premium y avisos. */
  warm: '#F8E7A8',
  warmInk: '#7D5F00',
  warmSoft: '#FDF7DF',
  warmBorder: '#EFD98A',

  /** Solo para controles desactivados (WCAG los exime del contraste). */
  disabled: '#9AA39E',
  disabledSoft: '#EEF1EF',
  photoBackground: '#0E1114',
  /** Velo oscuro sobre fotos para que se lea el texto blanco encima. */
  scrim: 'rgba(14, 17, 20, 0.45)',
  /** Velo más oscuro justo detrás de texto pequeño sobre foto (AA aunque la foto sea blanca). */
  scrimStrong: 'rgba(36, 58, 49, 0.8)', // verde muy oscuro, como el degradado del diseño
  /** Sombra del marco de "móvil" en la web. */
  frameShadow: 'rgba(20, 32, 43, 0.18)',
  outside: '#DCE1E6', // fondo alrededor del "móvil" en la web
} as const;

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, pill: 999 } as const;

export const font = {
  /** Solo para etiquetas cortas dentro de gráficos (p. ej. el anillo de precisión). */
  tiny: 11,
  small: 13,
  body: 16,
  large: 18,
  title: 24,
  heading: 26,
  hero: 30,
  display: 32,
} as const;

/** Interlineado para textos de varias líneas. */
export const lineHeight = { small: 19, body: 24, display: 34 } as const;

/** Altura mínima de cualquier elemento táctil. */
export const touchMin = 48;

/** Altura de los botones grandes de acción. */
export const buttonHeight = touchMin + 8;

/**
 * Familias tipográficas (cargadas en `_layout.tsx`). En React Native cada peso
 * es una familia distinta: usar estas en lugar de `fontWeight`.
 */
export const fonts = {
  title: 'Fredoka_600SemiBold',
  titleBold: 'Fredoka_700Bold',
  body: 'Nunito_600SemiBold',
  bodyBold: 'Nunito_800ExtraBold',
  black: 'Nunito_900Black',
  italic: 'Nunito_700Bold_Italic',
} as const;

/** Etiqueta pequeña en mayúsculas sobre un título o una sección. */
export const overline = {
  fontFamily: fonts.bodyBold,
  fontSize: font.small,
  color: colors.textMuted,
  textTransform: 'uppercase',
  letterSpacing: 0.5,
} as const;

/** Sombra sólida inferior (efecto "botón físico") del diseño. */
export function solidShadow(offset: number, color: string = colors.shadow) {
  return { boxShadow: `0 ${offset}px 0 ${color}` };
}

/**
 * Estilo al pulsar un elemento con `solidShadow(offset)`: baja lo que encoge la
 * sombra, como un botón físico que se hunde.
 */
export function pressedShadow(offset: number, pressed = 1, color: string = colors.shadow) {
  return { transform: [{ translateY: offset - pressed }], ...solidShadow(pressed, color) };
}

/** Grosor de bordes: fino (separadores), normal (tarjetas) y grueso (marcos de foto). */
export const border = { thin: 1, regular: 2, thick: 3 } as const;

/** Giro leve de iconos y recuadros decorativos (estilo del diseño). */
export const tilt = '-4deg';
/** Giro más leve para iconos pequeños dentro de tarjetas. */
export const tiltSoft = '-3deg';

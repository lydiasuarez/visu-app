/** Colores, espaciados y tamaños compartidos por toda la interfaz (tema claro). */
export const colors = {
  background: '#F4F6F8',
  surface: '#FFFFFF',
  text: '#14202B',
  textMuted: '#5B6773',
  border: '#D9DEE3',
  primary: '#1F6F4A',
  primaryText: '#FFFFFF',
  primarySoft: '#E3F1EA',
  correct: '#1E8A4C',
  correctSoft: '#E2F5EA',
  wrong: '#C62828',
  wrongSoft: '#FDE7E7',
  disabled: '#A3ACB5',
  disabledSoft: '#EDF0F2',
  photoBackground: '#0E1114',
  outside: '#DCE1E6', // fondo alrededor del "móvil" en la web
} as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const font = { small: 13, body: 16, large: 18, title: 24, hero: 30 } as const;

/** Altura mínima de cualquier elemento táctil. */
export const touchMin = 48;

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

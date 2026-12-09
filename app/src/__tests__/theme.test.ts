import { describe, expect, it } from 'vitest';

import { contrast } from '@/color';
import { colors } from '@/theme';

describe('contrast', () => {
  it('sigue la fórmula WCAG (negro/blanco = 21, mismo color = 1, simétrico)', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#477B61', '#477B61')).toBe(1);
    expect(contrast('#FFFFFF', '#477B61')).toBe(contrast('#477B61', '#FFFFFF'));
  });
});

// Cada pareja [texto, fondo] que la interfaz usa de verdad. Queda fuera a
// propósito `disabled` (solo en controles desactivados, que WCAG exime).
const textPairs: [keyof typeof colors, keyof typeof colors][] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['textMuted', 'background'],
  ['textMuted', 'surface'],
  ['textMuted', 'disabledSoft'], // botón desactivado y letra de las opciones
  ['textMuted', 'primarySoft'], // detalle de la tarjeta de nivel elegida
  ['primaryText', 'primary'], // botón principal
  ['primaryText', 'primaryInk'], // letra de la opción elegida
  ['primaryInk', 'surface'],
  ['primaryInk', 'primarySoft'], // chip y botón secundario pulsado
  ['correct', 'correctSoft'],
  ['correct', 'surface'],
  ['wrong', 'wrongSoft'],
  ['wrong', 'surface'],
  ['accentInk', 'accentSoft'],
  ['warmInk', 'warmSoft'],
];

describe('paleta: contraste WCAG AA (4,5:1) en textos', () => {
  it.each(textPairs)('%s sobre %s', (fg, bg) => {
    expect(contrast(colors[fg], colors[bg])).toBeGreaterThanOrEqual(4.5);
  });
});

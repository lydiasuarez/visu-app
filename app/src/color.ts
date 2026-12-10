/** Utilidades de color sin dependencias (se pueden probar con Vitest). */

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = channels.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Ratio de contraste WCAG entre dos colores #RRGGBB. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/**
 * Color resultante de un velo `rgba(r, g, b, a)` sobre un fondo #RRGGBB (p. ej.
 * el peor caso de una foto: blanco). Devuelve #RRGGBB.
 */
export function overlay(rgba: string, background: string): string {
  const m = rgba.match(/rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)/);
  if (!m) throw new Error(`Color con transparencia no válido: ${rgba}`);
  const alpha = Number(m[4]);
  const hex = [1, 2, 3].map((i, k) => {
    const under = parseInt(background.slice(1 + k * 2, 3 + k * 2), 16);
    const mixed = Math.round(Number(m[i]) * alpha + under * (1 - alpha));
    return mixed.toString(16).padStart(2, '0');
  });
  return `#${hex.join('')}`.toUpperCase();
}

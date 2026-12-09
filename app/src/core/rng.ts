import type { Rng } from './types';

/** Generador pseudoaleatorio con semilla (mulberry32). Devuelve números en [0, 1). */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rng por defecto (no determinista). */
export const defaultRng: Rng = Math.random;

/** Entero aleatorio en [0, n). */
export function randomInt(n: number, rng: Rng = defaultRng): number {
  return Math.floor(rng() * n);
}

/** Elemento aleatorio de una lista no vacía. */
export function pick<T>(list: readonly T[], rng: Rng = defaultRng): T {
  if (list.length === 0) throw new Error('pick: lista vacía');
  return list[randomInt(list.length, rng)];
}

/** Copia barajada (Fisher-Yates). No modifica la lista original. */
export function shuffle<T>(list: readonly T[], rng: Rng = defaultRng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

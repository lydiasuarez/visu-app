import type { Item } from './types';

/** Rangos taxonómicos de mayor a menor. */
export const RANKS = ['kingdom', 'phylum', 'class', 'order', 'family', 'genus'] as const;
export type Rank = (typeof RANKS)[number];

/** Nombre en español de cada rango (para las explicaciones). */
export const RANK_LABELS_ES: Record<Rank, string> = {
  kingdom: 'Reino',
  phylum: 'Filo',
  class: 'Clase',
  order: 'Orden',
  family: 'Familia',
  genus: 'Género',
};

function latin(item: Item, rank: Rank): string | null {
  return item.taxonomy?.[rank] ?? null;
}

function spanish(item: Item, rank: Rank): string | null {
  if (rank === 'kingdom' || rank === 'genus') return null; // taxonomy_es no los tiene
  return item.taxonomy_es?.[rank] ?? null;
}

/**
 * ¿Coinciden dos items en un rango?
 * - true / false si se puede decidir; null si no hay datos comparables.
 * Se compara en latín si ambos lo tienen; si no, en español si ambos lo tienen
 * (nunca se mezcla latín con español, que daría falsos "distintos").
 */
export function sameAtRank(a: Item, b: Item, rank: Rank): boolean | null {
  const la = latin(a, rank);
  const lb = latin(b, rank);
  if (la !== null && lb !== null) return la === lb;
  const sa = spanish(a, rank);
  const sb = spanish(b, rank);
  if (sa !== null && sb !== null) return sa === sb;
  return null;
}

/** Número de rangos iniciales (reino→género) en los que coinciden. Un dato desconocido corta la cuenta. */
export function sharedDepth(a: Item, b: Item): number {
  let depth = 0;
  for (const rank of RANKS) {
    if (sameAtRank(a, b, rank) !== true) break;
    depth++;
  }
  return depth;
}

/** Rango compartido más profundo, o null si no comparten ni el reino. */
export function deepestSharedRank(a: Item, b: Item): Rank | null {
  const depth = sharedDepth(a, b);
  return depth === 0 ? null : RANKS[depth - 1];
}

/** Nombre para mostrar de un rango: español si existe, si no latín. */
export function displayRank(item: Item, rank: Rank): string | null {
  return spanish(item, rank) ?? latin(item, rank);
}

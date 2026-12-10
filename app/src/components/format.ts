import type { Catalog, Item } from '@/core/types';

/** "Cnidarios · Antozoos · Escleroactinios · Acropóridos" */
export function taxonomySummary(item: Item): string {
  const t = item.taxonomy_es;
  if (!t) return '';
  return [t.phylum, t.class, t.order, t.family].filter(Boolean).join(' · ');
}

export function commonNames(item: Item): string {
  return item.common_names_es.join(', ');
}

/**
 * Nombres legibles de las regiones de un item ("andalucia" → "Andalucía"),
 * solo de las comunidades elegidas si se indican.
 */
export function regionNames(catalog: Catalog, item: Item, only?: readonly string[]): string[] {
  return item.regions
    .filter((id) => !only || only.includes(id))
    .map((id) => catalog.regions.find((r) => r.id === id)?.name ?? id);
}

const RANK_TEXT: Record<string, string> = {
  genus: 'Comparten el mismo género',
  family: 'Comparten la misma familia',
  order: 'Comparten el mismo orden',
  class: 'Comparten la misma clase',
  phylum: 'Comparten el mismo filo',
  kingdom: 'Solo comparten el reino',
};

export function sharedRankText(rank: string | null): string {
  return rank ? (RANK_TEXT[rank] ?? '') : 'No comparten ningún grupo taxonómico';
}

/** "1 especie" / "3 especies": el número con la palabra en singular o plural. */
export function countOf(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export const especies = (n: number) => countOf(n, 'especie', 'especies');
export const fichas = (n: number) => countOf(n, 'ficha', 'fichas');

/**
 * Aviso cuando se piden más preguntas de las especies que hay (null si no hace
 * falta). `scope`: "Este tema" o "Tu temario".
 */
export function sizeNote(available: number, size: number, scope: string): string | null {
  if (available === 0 || size <= available) return null;
  return `${scope} tiene ${especies(available)}: se usará${available === 1 ? ' esa' : 'n todas'}.`;
}

/**
 * Lógica de la pestaña Recursos (atlas de fichas): bloques del temario, grupos
 * de cada bloque, orden de la cuadrícula, búsqueda, taxonomía de la ficha y
 * especies con las que se puede confundir. TypeScript puro.
 */
import { examItems } from './catalog';
import { confusionPartners } from './distractors';
import { RANK_LABELS_ES, deepestSharedRank, sharedDepth, type Rank } from './taxonomy';
import type { Catalog, Confusion, Item, Topic } from './types';

// ---------------------------------------------------------------- bloques

/** Bloques del temario, en el orden del diseño (aunque aún no tengan datos). */
export const ATLAS_BLOCKS = [
  { id: 'animales', name: 'Animales' },
  { id: 'plantas', name: 'Plantas' },
  { id: 'hongos', name: 'Hongos' },
  { id: 'rocas', name: 'Rocas' },
  { id: 'minerales', name: 'Minerales' },
  { id: 'fosiles', name: 'Fósiles' },
] as const;

export type BlockId = (typeof ATLAS_BLOCKS)[number]['id'];

export interface BlockSummary {
  id: BlockId;
  name: string;
  /** Tema raíz del bloque en el catálogo (null si aún no hay). */
  topicId: string | null;
  /** Fichas de examen de las comunidades elegidas. 0 = "Próximamente". */
  count: number;
}

/** Los seis bloques con su número de fichas para las comunidades elegidas. */
export function atlasBlocks(catalog: Catalog, regionIds: readonly string[]): BlockSummary[] {
  return ATLAS_BLOCKS.map(({ id, name }) => {
    const root = catalog.topics.find((t) => t.block === id && t.parent_id === null);
    const count = root ? examItems(catalog, { regionIds, topicId: root.id }).length : 0;
    return { id, name, topicId: root?.id ?? null, count };
  });
}

// ------------------------------------------------------------------ temas

/** "Animales I: Poríferos y Cnidarios" → título "Animales I" y detalle "Poríferos y Cnidarios". */
export function topicLabel(topic: Topic): { title: string; detail: string | null } {
  const at = topic.name.indexOf(':');
  if (at < 0) return { title: topic.name, detail: null };
  return { title: topic.name.slice(0, at).trim(), detail: topic.name.slice(at + 1).trim() || null };
}

export interface AtlasGroup {
  topic: Topic;
  title: string;
  detail: string | null;
  count: number;
}

/** Subtemas directos de un tema, en orden, solo los que tienen fichas en las comunidades elegidas. */
export function atlasGroups(
  catalog: Catalog,
  topicId: string,
  regionIds: readonly string[],
): AtlasGroup[] {
  return catalog.topics
    .filter((t) => t.parent_id === topicId)
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name, 'es'))
    .map((topic) => ({
      topic,
      ...topicLabel(topic),
      count: examItems(catalog, { regionIds, topicId: topic.id }).length,
    }))
    .filter((g) => g.count > 0);
}

/** Bloque al que pertenece un tema (por su campo `block`). */
export function blockOf(topic: Topic): (typeof ATLAS_BLOCKS)[number] | undefined {
  return ATLAS_BLOCKS.find((b) => b.id === topic.block);
}

// ------------------------------------------------------------- cuadrícula

export type AtlasSort = 'az' | 'class';

export interface AtlasSection {
  /** Encabezado del grupo (null en el orden A–Z, que va en un solo bloque). */
  title: string | null;
  items: Item[];
}

const byName = (a: Item, b: Item) => a.answer.name.localeCompare(b.answer.name, 'es');

/** Clase para agrupar: en español si existe, si no en latín. */
function className(item: Item): string {
  return item.taxonomy_es?.class ?? item.taxonomy?.class ?? 'Sin clasificar';
}

/** Fichas en orden alfabético (un solo bloque) o agrupadas por clase. */
export function atlasSections(items: readonly Item[], sort: AtlasSort): AtlasSection[] {
  const sorted = [...items].sort(byName);
  if (sort === 'az') return sorted.length > 0 ? [{ title: null, items: sorted }] : [];
  const groups = new Map<string, Item[]>();
  for (const item of sorted) {
    const key = className(item);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b, 'es'))
    .map(([title, list]) => ({ title, items: list }));
}

/** Posición de una ficha en su tema (orden A–Z), p. ej. "Ficha 3 de 29". */
export function sheetPosition(
  catalog: Catalog,
  item: Item,
  regionIds: readonly string[],
): { topic: Topic; index: number; total: number } | null {
  const topic = catalog.topics.find((t) => item.topic_ids.includes(t.id));
  if (!topic) return null;
  const list = examItems(catalog, { regionIds, topicId: topic.id }).sort(byName);
  const index = list.findIndex((i) => i.id === item.id);
  return index < 0 ? null : { topic, index: index + 1, total: list.length };
}

// ---------------------------------------------------------------- búsqueda

/** Minúsculas y sin tildes, para comparar "anemona" con "Anémona". */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function wordStarts(text: string, query: string): boolean {
  return text.startsWith(query) || text.split(/[\s,()-]+/).some((w) => w.startsWith(query));
}

/**
 * Busca por nombre científico o común (sin distinguir tildes ni mayúsculas) y
 * por grupo taxonómico (filo, clase, orden, familia, género, en latín o en
 * español). Primero las que empiezan por lo buscado, luego las que lo
 * contienen y al final las que coinciden solo por su grupo.
 */
export function searchItems(items: readonly Item[], query: string): Item[] {
  const q = normalizeText(query);
  if (q === '') return [];
  const scored: { item: Item; score: number }[] = [];
  for (const item of items) {
    const names = [item.answer.name, ...item.common_names_es].map(normalizeText);
    const groups = [
      ...Object.values(item.taxonomy ?? {}),
      ...Object.values(item.taxonomy_es ?? {}),
    ].flatMap((g) => (g ? [normalizeText(g)] : []));
    const score = names.some((n) => wordStarts(n, q))
      ? 0
      : names.some((n) => n.includes(q))
        ? 1
        : groups.some((g) => wordStarts(g, q))
          ? 2
          : -1;
    if (score >= 0) scored.push({ item, score });
  }
  return scored.sort((a, b) => a.score - b.score || byName(a.item, b.item)).map((s) => s.item);
}

// ------------------------------------------------------------------- ficha

export interface TaxonomyRow {
  rank: Rank;
  /** "Filo", "Clase"… */
  label: string;
  /** Nombre en español, como en el temario ("Anélidos"). */
  name: string;
}

/** Rangos que da el temario (en español): el reino es el bloque y el género va en el nombre. */
const SYLLABUS_RANKS = ['phylum', 'class', 'order', 'family'] as const;

/** Filas de la taxonomía en español (filo → familia), solo las que tienen dato. */
export function taxonomyRows(item: Item): TaxonomyRow[] {
  return SYLLABUS_RANKS.flatMap((rank) => {
    const name = item.taxonomy_es?.[rank];
    return name ? [{ rank, label: RANK_LABELS_ES[rank], name }] : [];
  });
}

export interface Lookalike {
  item: Item;
  /** Rango compartido más profundo (null si no comparten ni el reino). */
  sharedRank: Rank | null;
  /** Ficha de confusión del catálogo, si la hay para este par. */
  confusion?: Confusion;
}

/** Profundidad mínima para sugerir un parecido: compartir al menos la clase. */
const MIN_SHARED_DEPTH = 3;

/**
 * Especies con las que se puede confundir: primero las marcadas en
 * `catalog.confusions`; después, del `pool`, las más emparentadas (al menos
 * de la misma clase), de más a menos cercanas y por orden alfabético.
 */
export function lookalikes(
  catalog: Catalog,
  item: Item,
  pool: readonly Item[],
  max = 3,
): Lookalike[] {
  const partners = confusionPartners(catalog, item.id);
  const confusionFor = (other: Item) =>
    catalog.confusions.find((c) => c.items.includes(item.id) && c.items.includes(other.id));
  const marked = catalog.items
    .filter((i) => partners.has(i.id) && i.status === 'exam')
    .sort(byName);
  const related = pool
    .filter((i) => i.id !== item.id && !partners.has(i.id))
    .map((i) => ({ i, depth: sharedDepth(item, i) }))
    .filter((r) => r.depth >= MIN_SHARED_DEPTH)
    .sort((a, b) => b.depth - a.depth || byName(a.i, b.i))
    .map((r) => r.i);
  return [...marked, ...related].slice(0, max).map((other) => {
    const confusion = confusionFor(other);
    const base = { item: other, sharedRank: deepestSharedRank(item, other) };
    return confusion ? { ...base, confusion } : base;
  });
}

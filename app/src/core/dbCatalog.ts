/**
 * Filas del catálogo en la base de datos (supabase/migrations/…_catalogo.sql)
 * → el tipo Catalog que usa la app. TypeScript puro: no sabe de Supabase ni
 * de red; quien lea las filas (core/bundled.ts, en el futuro) se las pasa.
 * Ver docs/09-base-de-datos.md.
 */
import type { Catalog, Confusion, Item, Problem, Taxonomy, TaxonomyEs } from './types';

export interface RegionRow {
  id: string;
  name: string;
}

export interface TopicRow {
  id: string;
  name: string;
  block: string;
  parent_id: string | null;
  sort_order: number;
}

export interface ItemRow {
  id: string;
  kind: Item['kind'];
  status: Item['status'];
  answer_name: string;
  answer_genus: string | null;
  answer_epithet: string | null;
  name_in_source: string;
  common_names_es: string[];
  taxonomy: Partial<Taxonomy> | null;
  taxonomy_es: Partial<TaxonomyEs> | null;
  gbif_key: number | null;
  sources: Item['sources'];
  problems: Partial<Problem>[];
  notes: string[];
  published: boolean;
}

export interface ItemTopicRow {
  item_id: string;
  topic_id: string;
  position: number;
}

export interface ItemRegionRow {
  item_id: string;
  region_id: string;
  position: number;
}

export interface ImageRow {
  id: string;
  item_id: string;
  file: string;
  width: number;
  height: number;
  sha256: string;
  phash: string;
  source: Item['sources'][number];
  position: number;
  published: boolean;
}

export interface ConfusionRow {
  id: string;
  differences: string;
  tips: string[];
  origin: Confusion['origin'];
}

export interface ConfusionItemRow {
  confusion_id: string;
  item_id: string;
  position: number;
}

/** Lo que devuelve get_catalog() en la base de datos: todas las tablas de una vez. */
export interface CatalogRows {
  schemaVersion: number;
  regions: RegionRow[];
  topics: TopicRow[];
  items: ItemRow[];
  itemTopics: ItemTopicRow[];
  itemRegions: ItemRegionRow[];
  images: ImageRow[];
  confusions: ConfusionRow[];
  confusionItems: ConfusionItemRow[];
}

/** Respuesta completa de get_catalog(): las filas y la versión publicada. */
export interface CatalogSnapshot extends CatalogRows {
  version: number | null;
}

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;
const byId = (a: { id: string }, b: { id: string }) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const byItem = (a: { item_id: string }, b: { item_id: string }) =>
  a.item_id < b.item_id ? -1 : a.item_id > b.item_id ? 1 : 0;

function groupBy<T>(rows: T[], key: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>();
  for (const row of rows) groups.set(key(row), [...(groups.get(key(row)) ?? []), row]);
  return groups;
}

function taxonomyFrom(t: Partial<Taxonomy> | null): Taxonomy | null {
  if (!t) return null;
  const { kingdom = null, phylum = null, order = null, family = null, genus = null } = t;
  return { kingdom, phylum, class: t.class ?? null, order, family, genus };
}

function taxonomyEsFrom(t: Partial<TaxonomyEs> | null): TaxonomyEs | null {
  if (!t) return null;
  return { phylum: t.phylum ?? null, class: t.class ?? null, order: t.order ?? null, family: t.family ?? null };
}

/**
 * Monta el catálogo con la misma forma que el empaquetado: solo lo publicado,
 * y cada lista en su orden (temas y fotos por posición).
 */
export function catalogFromRows(rows: CatalogRows): Catalog {
  const items = rows.items.filter((item) => item.published).sort(byId);
  const itemIds = new Set(items.map((item) => item.id));
  const images = rows.images
    .filter((image) => image.published && itemIds.has(image.item_id))
    // Como en images.json: por especie y, dentro, en el orden de sus fotos.
    .sort((a, b) => byItem(a, b) || byPosition(a, b) || byId(a, b));
  const topicsOf = groupBy([...rows.itemTopics].sort(byPosition), (row) => row.item_id);
  const regionsOf = groupBy([...rows.itemRegions].sort(byPosition), (row) => row.item_id);
  const imagesOf = groupBy(images, (image) => image.item_id);
  const confusionItems = groupBy(
    [...rows.confusionItems].filter((row) => itemIds.has(row.item_id)).sort(byPosition),
    (row) => row.confusion_id,
  );

  return {
    schema_version: rows.schemaVersion,
    regions: [...rows.regions].sort(byId).map(({ id, name }) => ({ id, name })),
    topics: [...rows.topics].sort(byId).map(({ id, name, block, parent_id, sort_order }) => ({
      id,
      name,
      block,
      parent_id,
      order: sort_order,
    })),
    items: items.map((row) => ({
      id: row.id,
      kind: row.kind,
      status: row.status,
      answer: { name: row.answer_name, genus: row.answer_genus, epithet: row.answer_epithet },
      name_in_source: row.name_in_source,
      common_names_es: row.common_names_es,
      taxonomy: taxonomyFrom(row.taxonomy),
      taxonomy_es: taxonomyEsFrom(row.taxonomy_es),
      gbif_key: row.gbif_key,
      topic_ids: (topicsOf.get(row.id) ?? []).map((t) => t.topic_id),
      regions: (regionsOf.get(row.id) ?? []).map((r) => r.region_id),
      image_ids: (imagesOf.get(row.id) ?? []).map((image) => image.id),
      sources: row.sources,
      problems: row.problems.map((p) => ({
        type: p.type ?? 'other',
        detail: p.detail ?? '',
        proposed_name: p.proposed_name ?? null,
      })),
      notes: row.notes,
    })),
    images: images.map(({ id, item_id, file, width, height, sha256, phash, source }) => ({
      id,
      item_id,
      file,
      width,
      height,
      sha256,
      phash,
      source,
    })),
    // Una confusión necesita al menos dos especies publicadas.
    confusions: [...rows.confusions]
      .sort(byId)
      .map(({ id, differences, tips, origin }) => ({
        id,
        items: (confusionItems.get(id) ?? []).map((row) => row.item_id),
        differences,
        tips,
        origin,
      }))
      .filter((c) => c.items.length >= 2),
  };
}

import type { Catalog, Item, Topic } from './types';

export interface ExamFilter {
  /** Comunidades a las que se presenta: vale una especie de cualquiera de ellas. */
  regionIds: readonly string[];
  topicId?: string;
}

/** Nodo del árbol de temas. examCount: items de examen del tema y sus subtemas (de las regiones pedidas, o de todas). */
export interface TopicNode {
  topic: Topic;
  children: TopicNode[];
  examCount: number;
}

/** Ids del tema y de todos sus descendientes. */
export function topicDescendants(catalog: Catalog, topicId: string): Set<string> {
  const ids = new Set<string>([topicId]);
  let added = true;
  while (added) {
    added = false;
    for (const t of catalog.topics) {
      if (t.parent_id !== null && ids.has(t.parent_id) && !ids.has(t.id)) {
        ids.add(t.id);
        added = true;
      }
    }
  }
  return ids;
}

/**
 * Items de examen (status "exam") con al menos una foto, de cualquiera de las
 * regiones elegidas (sin repetir); con topicId, solo ese tema y sus subtemas.
 * Sin foto no hay nada que reconocer: no cuentan ni se practican.
 */
export function examItems(catalog: Catalog, filter: ExamFilter): Item[] {
  const topics = filter.topicId ? topicDescendants(catalog, filter.topicId) : null;
  return catalog.items.filter(
    (item) =>
      isPracticable(item) &&
      item.regions.some((r) => filter.regionIds.includes(r)) &&
      (topics === null || item.topic_ids.some((t) => topics.has(t))),
  );
}

/** De examen y con foto: se puede contar, practicar y ver en el atlas. */
export function isPracticable(item: Item): boolean {
  return item.status === 'exam' && item.image_ids.length > 0;
}

/** Marca o desmarca una comunidad; el resultado sigue el orden del catálogo. */
export function toggleRegion(catalog: Catalog, regionIds: readonly string[], id: string): string[] {
  const next = regionIds.includes(id) ? regionIds.filter((r) => r !== id) : [...regionIds, id];
  return catalog.regions.map((r) => r.id).filter((r) => next.includes(r));
}

/**
 * Lee las comunidades guardadas en el dispositivo. Descarta lo que no se
 * entienda o ya no exista en el catálogo (p. ej. tras una actualización).
 */
export function parseSavedRegions(catalog: Catalog, raw: string | null): string[] {
  if (!raw) return [];
  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(saved)) return [];
  return catalog.regions.map((r) => r.id).filter((id) => saved.includes(id));
}

/** Busca un item por id; undefined si no existe (para pantallas que no deben romperse). */
export function findItem(catalog: Catalog, itemId: string): Item | undefined {
  return catalog.items.find((i) => i.id === itemId);
}

/** Nombre de un tema, o "Todo el temario" si no se eligió ninguno (o no existe). */
export function topicLabel(catalog: Catalog, topicId?: string): string {
  return catalog.topics.find((t) => t.id === topicId)?.name ?? 'Todo el temario';
}

/** Busca un item por id (lanza error si no existe). */
export function getItem(catalog: Catalog, itemId: string): Item {
  const item = catalog.items.find((i) => i.id === itemId);
  if (!item) throw new Error(`Item desconocido: ${itemId}`);
  return item;
}

/**
 * Árbol de temas ordenado por `order`, con el número de items de examen de
 * cada rama; con `regionIds`, solo cuenta los de esas comunidades.
 */
export function topicTree(catalog: Catalog, regionIds?: readonly string[]): TopicNode[] {
  const byOrder = (a: Topic, b: Topic) => a.order - b.order || a.name.localeCompare(b.name);
  const build = (parentId: string | null): TopicNode[] =>
    catalog.topics
      .filter((t) => t.parent_id === parentId)
      .sort(byOrder)
      .map((topic) => {
        const ids = topicDescendants(catalog, topic.id);
        const examCount = catalog.items.filter(
          (i) =>
            isPracticable(i) &&
            (!regionIds || i.regions.some((r) => regionIds.includes(r))) &&
            i.topic_ids.some((t) => ids.has(t)),
        ).length;
        return { topic, children: build(topic.id), examCount };
      });
  return build(null);
}

/** Quita del árbol las ramas sin especies de examen (no hay nada que practicar). */
export function withSpecies(nodes: readonly TopicNode[]): TopicNode[] {
  return nodes
    .filter((n) => n.examCount > 0)
    .map((n) => ({ ...n, children: withSpecies(n.children) }));
}

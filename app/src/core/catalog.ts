import type { Catalog, Item, Topic } from './types';

export interface ExamFilter {
  regionId: string;
  topicId?: string;
}

/** Nodo del árbol de temas. examCount: items de examen del tema y sus subtemas (todas las regiones). */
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

/** Items de examen (status "exam") de una región; con topicId, solo ese tema y sus subtemas. */
export function examItems(catalog: Catalog, filter: ExamFilter): Item[] {
  const topics = filter.topicId ? topicDescendants(catalog, filter.topicId) : null;
  return catalog.items.filter(
    (item) =>
      item.status === 'exam' &&
      item.regions.includes(filter.regionId) &&
      (topics === null || item.topic_ids.some((t) => topics.has(t))),
  );
}

/** Busca un item por id (lanza error si no existe). */
export function getItem(catalog: Catalog, itemId: string): Item {
  const item = catalog.items.find((i) => i.id === itemId);
  if (!item) throw new Error(`Item desconocido: ${itemId}`);
  return item;
}

/** Árbol de temas ordenado por `order`, con el número de items de examen de cada rama. */
export function topicTree(catalog: Catalog): TopicNode[] {
  const byOrder = (a: Topic, b: Topic) => a.order - b.order || a.name.localeCompare(b.name);
  const build = (parentId: string | null): TopicNode[] =>
    catalog.topics
      .filter((t) => t.parent_id === parentId)
      .sort(byOrder)
      .map((topic) => {
        const ids = topicDescendants(catalog, topic.id);
        const examCount = catalog.items.filter(
          (i) => i.status === 'exam' && i.topic_ids.some((t) => ids.has(t)),
        ).length;
        return { topic, children: build(topic.id), examCount };
      });
  return build(null);
}

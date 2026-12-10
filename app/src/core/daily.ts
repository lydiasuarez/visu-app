import { examItems } from './catalog';
import { buildChoiceQuestion } from './session';
import type { Catalog, ChoiceQuestion, Item } from './types';

/** "2026-12-10" en hora local: el reto cambia a medianoche del dispositivo. */
export function dayKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Especie del reto del día: la misma durante todo el día y para todos, y
 * distinta de un día a otro (hash del día sobre la lista ordenada por id).
 */
export function dailyItem(items: readonly Item[], date: Date): Item | null {
  // Solo especies con foto: el reto es reconocer una imagen.
  const withPhoto = items.filter((i) => i.image_ids.length > 0);
  if (withPhoto.length === 0) return null;
  const sorted = withPhoto.sort((a, b) => a.id.localeCompare(b.id));
  let hash = 0;
  for (const ch of dayKey(date)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return sorted[hash % sorted.length];
}

/**
 * Pregunta del reto del día (nivel fácil): distractores de las comunidades
 * elegidas. null si la especie no existe.
 */
export function buildDailyQuestion(
  catalog: Catalog,
  itemId: string,
  regionIds: readonly string[],
): ChoiceQuestion | null {
  const item = catalog.items.find((i) => i.id === itemId);
  if (!item) return null;
  return buildChoiceQuestion(catalog, item, 1, examItems(catalog, { regionIds }));
}

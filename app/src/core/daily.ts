import { examItems, isPracticable } from './catalog';
import { closeDistractors } from './distractors';
import { explainMistake } from './explain';
import { defaultRng, shuffle } from './rng';
import { randomImage } from './session';
import { RANK_LABELS_ES, RANKS, displayRank } from './taxonomy';
import type { Catalog, ChoiceQuestion, Item, Rng } from './types';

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
  const withPhoto = items.filter(isPracticable);
  if (withPhoto.length === 0) return null;
  const sorted = withPhoto.sort((a, b) => a.id.localeCompare(b.id));
  let hash = 0;
  for (const ch of dayKey(date)) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return sorted[hash % sorted.length];
}

/** El reto del día se elige entre dos: la correcta y la que más se le parece. */
export const DAILY_OPTIONS = 2;

/**
 * Pregunta del reto del día (corrección al momento): la especie y su pariente
 * más cercano de las comunidades elegidas (como en el nivel intermedio, pero
 * solo uno). null si la especie no existe.
 */
export function buildDailyQuestion(
  catalog: Catalog,
  itemId: string,
  regionIds: readonly string[],
  rng: Rng = defaultRng,
): ChoiceQuestion | null {
  const item = catalog.items.find((i) => i.id === itemId);
  if (!item) return null;
  const pool = examItems(catalog, { regionIds });
  const [similar] = closeDistractors(catalog, item, pool, rng, DAILY_OPTIONS - 1);
  const imageId = randomImage(item, rng);
  const options = shuffle([item.id, ...(similar ? [similar.id] : [])], rng);
  return { kind: 'choice', level: 1, itemId: item.id, imageId, options };
}

/**
 * Grupo de la especie para la etiqueta de la foto (p. ej. «Anélidos»): su tema
 * más concreto. El reto no depende de la comunidad, así que no se muestra.
 */
export function dailyGroup(catalog: Catalog, item: Item): string | null {
  const depth = (id: string): number => {
    const topic = catalog.topics.find((t) => t.id === id);
    return topic?.parent_id ? 1 + depth(topic.parent_id) : 0;
  };
  const known = item.topic_ids.filter((id) => catalog.topics.some((t) => t.id === id));
  if (known.length === 0) return null;
  const deepest = known.reduce((a, b) => (depth(b) > depth(a) ? b : a));
  return catalog.topics.find((t) => t.id === deepest)?.name ?? null;
}

export interface DailyComparison {
  /** Filo → género de las dos especies («?» si falta el dato). */
  rows: { rank: string; correct: string; chosen: string }[];
  /** «Solo comparten el reino Animalia», «Comparten hasta la familia Felinos»… */
  shared: string;
  /** Pista visual de la ficha de confusión del catálogo (solo si existe el par). */
  clue?: { text: string; tips: string[] };
}

/** Lo que se enseña al fallar el reto: en qué se parecen y en qué no. */
export function dailyComparison(
  catalog: Catalog,
  correctId: string,
  chosenId: string,
): DailyComparison {
  const { correct, chosen, sharedRank, confusion } = explainMistake(catalog, correctId, chosenId);
  const rows = RANKS.filter((rank) => rank !== 'kingdom').map((rank) => ({
    rank: RANK_LABELS_ES[rank],
    correct: displayRank(correct, rank) ?? '?',
    chosen: displayRank(chosen, rank) ?? '?',
  }));
  const label = sharedRank ? RANK_LABELS_ES[sharedRank].toLowerCase() : '';
  const name = sharedRank ? (displayRank(correct, sharedRank) ?? '') : '';
  const shared =
    sharedRank === null
      ? 'No comparten ni el reino'
      : sharedRank === 'kingdom'
        ? `Solo comparten el reino ${name}`
        : `Comparten hasta ${label === 'clase' || label === 'familia' ? 'la' : 'el'} ${label} ${name}`;
  const clue = confusion?.differences.trim()
    ? { text: confusion.differences.trim(), tips: confusion.tips }
    : undefined;
  return clue ? { rows, shared, clue } : { rows, shared };
}

/** Lo que se guarda del reto de hoy: para no repetirlo y volver a ver el resultado. */
export interface DailyRecord {
  day: string;
  question: ChoiceQuestion;
  answeredItemId: string;
  correct: boolean;
}

/** El reto guardado si es de hoy y sigue teniendo sentido (si no, null). */
export function parseDailyRecord(
  catalog: Catalog,
  raw: string | null,
  today: Date,
): DailyRecord | null {
  if (!raw) return null;
  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return null;
  }
  const r = saved as Partial<DailyRecord> | null;
  const q = r?.question;
  const valid =
    r?.day === dayKey(today) &&
    typeof r.answeredItemId === 'string' &&
    typeof r.correct === 'boolean' &&
    q?.kind === 'choice' &&
    Array.isArray(q.options) &&
    [q.itemId, r.answeredItemId, ...q.options].every((id) =>
      catalog.items.some((i) => i.id === id),
    );
  return valid ? (r as DailyRecord) : null;
}

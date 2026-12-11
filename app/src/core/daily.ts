import { examItems, isPracticable } from './catalog';
import { closeDistractors } from './distractors';
import { explainMistake } from './explain';
import { defaultRng, shuffle } from './rng';
import { randomImage } from './session';
import { RANK_LABELS_ES, RANKS, displayRank, sameAtRank, type Rank } from './taxonomy';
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
  /** Filo → familia de las dos especies, en español («?» si falta el dato). */
  rows: { rank: string; correct: string; chosen: string; italic: boolean }[];
  /**
   * Hasta dónde comparten: «Solo comparten el reino» + «Animalia». `name` va
   * aparte para ponerlo en cursiva si es un género.
   */
  shared: { text: string; name: string; italic: boolean };
  /** Pista visual de la ficha de confusión del catálogo (solo si existe el par). */
  clue?: { text: string; tips: string[] };
}

const ARTICLE: Record<Rank, string> = {
  kingdom: 'el',
  phylum: 'el',
  class: 'la',
  order: 'el',
  family: 'la',
  genus: 'el',
};

/**
 * Rango más profundo que se sabe que comparten, sin tomar un dato que falta
 * por una diferencia (se sigue mirando más abajo); `unsure` si faltaba alguno.
 */
function sharedRank(a: Item, b: Item): { rank: Rank | null; unsure: boolean; differ: boolean } {
  let rank: Rank | null = null;
  let unsure = false;
  for (const r of RANKS) {
    const same = sameAtRank(a, b, r);
    if (same === false) return { rank, unsure, differ: true };
    if (same === null) unsure = true;
    else rank = r;
  }
  return { rank, unsure, differ: false };
}

function sharedText(a: Item, b: Item): DailyComparison['shared'] {
  const { rank, unsure, differ } = sharedRank(a, b);
  if (rank === null) {
    const text = differ && !unsure ? 'No comparten ni el reino' : 'No hay datos para compararlas';
    return { text, name: '', italic: false };
  }
  const name = displayRank(a, rank) ?? '';
  const label = `${ARTICLE[rank]} ${RANK_LABELS_ES[rank].toLowerCase()}`;
  const text =
    rank === 'kingdom' && !unsure
      ? `Solo comparten ${label}`
      : `Comparten ${unsure ? 'al menos ' : ''}hasta ${label}`;
  return { text, name, italic: rank === 'genus' };
}

/** Lo que se enseña al fallar el reto: en qué se parecen y en qué no. */
export function dailyComparison(
  catalog: Catalog,
  correctId: string,
  chosenId: string,
): DailyComparison {
  const { correct, chosen, confusion } = explainMistake(catalog, correctId, chosenId);
  // Como en el temario: filo → familia en español.
  const rows = RANKS.filter((rank) => rank !== 'kingdom' && rank !== 'genus').map((rank) => ({
    rank: RANK_LABELS_ES[rank],
    correct: displayRank(correct, rank) ?? '?',
    chosen: displayRank(chosen, rank) ?? '?',
    italic: false,
  }));
  const shared = sharedText(correct, chosen);
  const clue = confusion?.differences.trim()
    ? { text: confusion.differences.trim(), tips: confusion.tips }
    : undefined;
  return clue ? { rows, shared, clue } : { rows, shared };
}

/** Lo que se guarda del reto de hoy: para no repetirlo y volver a ver el resultado. */
export interface DailyRecord {
  day: string;
  /** Cuenta que lo hizo (null sin cuenta): otra cuenta en el mismo móvil no lo hereda. */
  userId: string | null;
  question: ChoiceQuestion;
  answeredItemId: string;
  correct: boolean;
}

/** El reto guardado si es de hoy, de esta cuenta y sigue teniendo sentido (si no, null). */
export function parseDailyRecord(
  catalog: Catalog,
  raw: string | null,
  today: Date,
  userId: string | null,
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
    (r.userId ?? null) === userId &&
    typeof r.answeredItemId === 'string' &&
    typeof r.correct === 'boolean' &&
    q?.kind === 'choice' &&
    Array.isArray(q.options) &&
    [q.itemId, r.answeredItemId, ...q.options].every((id) =>
      catalog.items.some((i) => i.id === id),
    );
  return valid ? { ...(r as DailyRecord), userId } : null;
}

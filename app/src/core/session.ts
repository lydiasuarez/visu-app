import { examItems } from './catalog';
import { closeDistractors, easyDistractors } from './distractors';
import { defaultRng, pick, shuffle } from './rng';
import type {
  Catalog,
  ChoiceQuestion,
  Item,
  Level,
  Question,
  QuestionResult,
  Rng,
  WriteQuestion,
} from './types';

export interface SessionOptions {
  regionIds: readonly string[];
  topicId?: string;
  level: Level;
  size: number;
}

/** Imagen aleatoria del item. */
function randomImage(item: Item, rng: Rng): string {
  if (item.image_ids.length === 0) throw new Error(`El item ${item.id} no tiene imágenes`);
  return pick(item.image_ids, rng);
}

/** Pregunta de opción múltiple: el correcto + hasta 3 distractores del pool, barajados. */
export function buildChoiceQuestion(
  catalog: Catalog,
  item: Item,
  level: 1 | 2,
  pool: Item[],
  rng: Rng = defaultRng,
): ChoiceQuestion {
  const imageId = randomImage(item, rng);
  const distractors =
    level === 1 ? easyDistractors(item, pool, rng) : closeDistractors(catalog, item, pool, rng);
  const options = shuffle([item.id, ...distractors.map((d) => d.id)], rng);
  return { kind: 'choice', level, itemId: item.id, imageId, options };
}

/**
 * Esqueleto de pregunta de escritura (niveles 3 y 4; la interfaz aún no los implementa).
 * Nivel 3: se da el género o el epíteto al azar. Nivel 4: no se da nada.
 */
export function buildWriteQuestion(item: Item, level: 3 | 4, rng: Rng = defaultRng): WriteQuestion {
  const imageId = randomImage(item, rng);
  const given: WriteQuestion['given'] = {};
  if (level === 3) {
    const { genus, epithet } = item.answer;
    const giveGenus = genus && epithet ? rng() < 0.5 : Boolean(genus);
    if (giveGenus && genus) given.genus = genus;
    else if (epithet) given.epithet = epithet;
  }
  return { kind: 'write', level, itemId: item.id, imageId, given };
}

/**
 * Sesión de `size` preguntas con items distintos del tema (incluye subtemas), barajados.
 * Si hay menos items que `size`, se devuelven todos.
 * Los distractores salen de TODOS los items de examen de la región (no solo del tema):
 * más variedad y, en nivel 2, más parientes cercanos disponibles.
 */
export function buildSession(
  catalog: Catalog,
  options: SessionOptions,
  rng: Rng = defaultRng,
): Question[] {
  const { regionIds, topicId, level, size } = options;
  const items = shuffle(
    examItems(catalog, { regionIds, topicId }).filter((i) => i.image_ids.length > 0),
    rng,
  ).slice(0, Math.max(0, size));
  const pool = examItems(catalog, { regionIds });
  return items.map((item) =>
    level === 1 || level === 2
      ? buildChoiceQuestion(catalog, item, level, pool, rng)
      : buildWriteQuestion(item, level, rng),
  );
}

/** ¿Es correcta la opción elegida? */
export function checkChoice(q: ChoiceQuestion, chosenItemId: string): boolean {
  return q.itemId === chosenItemId;
}

/** Estado visual de una opción de respuesta. */
export type OptionState = 'idle' | 'selected' | 'correct' | 'wrong' | 'dimmed';

/**
 * Estado de cada opción. Mientras no se revela la respuesta solo se marca la
 * elegida (sin desvelar la correcta); al revelarla se marca la correcta, la
 * fallada (si la elegida no lo era) y el resto se apaga.
 */
export function choiceOptionState(
  q: ChoiceQuestion,
  optionId: string,
  selectedId: string | null,
  revealed: boolean,
): OptionState {
  if (!revealed) return optionId === selectedId ? 'selected' : 'idle';
  if (optionId === q.itemId) return 'correct';
  if (optionId === selectedId) return 'wrong';
  return 'dimmed';
}

/**
 * Guarda la respuesta de la pregunta `index`. Si ya había una, la reemplaza:
 * cada pregunta cuenta una sola vez (p. ej. ante un doble toque).
 */
export function setResultAt(
  results: readonly QuestionResult[],
  index: number,
  result: QuestionResult,
): QuestionResult[] {
  const next = [...results];
  next[index] = result;
  return next;
}

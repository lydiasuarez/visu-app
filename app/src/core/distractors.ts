import { defaultRng, shuffle } from './rng';
import { sharedDepth } from './taxonomy';
import type { Catalog, Item, Rng } from './types';

/** Número de distractores por pregunta (4 opciones en total). */
export const DISTRACTOR_COUNT = 3;

/** Ids de los items marcados como confundibles con `itemId` en catalog.confusions. */
export function confusionPartners(catalog: Catalog, itemId: string): Set<string> {
  const out = new Set<string>();
  for (const c of catalog.confusions) {
    if (c.items.includes(itemId)) for (const id of c.items) if (id !== itemId) out.add(id);
  }
  return out;
}

/** Candidatos válidos: del pool, sin el correcto, sin duplicados. */
function candidates(item: Item, pool: Item[]): Item[] {
  const seen = new Set<string>([item.id]);
  const out: Item[] = [];
  for (const c of pool) {
    if (seen.has(c.id)) continue;
    seen.add(c.id);
    out.push(c);
  }
  return out;
}

/**
 * Nivel 1 (fácil): distractores lo más lejanos posible del correcto.
 * Selección voraz: en cada paso se elige el candidato con menor profundidad
 * compartida con el correcto y, en empate, con menor profundidad compartida
 * máxima con los distractores ya elegidos (diversidad entre ellos).
 * Los empates restantes se resuelven al azar (se baraja antes; orden estable).
 */
export function easyDistractors(
  item: Item,
  pool: Item[],
  rng: Rng = defaultRng,
  count = DISTRACTOR_COUNT,
): Item[] {
  let remaining = shuffle(candidates(item, pool), rng);
  const chosen: Item[] = [];
  while (chosen.length < count && remaining.length > 0) {
    let best = 0;
    let bestScore: [number, number] = [Infinity, Infinity];
    remaining.forEach((c, idx) => {
      const toAnswer = sharedDepth(item, c);
      const toChosen = chosen.reduce((m, d) => Math.max(m, sharedDepth(c, d)), 0);
      if (toAnswer < bestScore[0] || (toAnswer === bestScore[0] && toChosen < bestScore[1])) {
        best = idx;
        bestScore = [toAnswer, toChosen];
      }
    });
    chosen.push(remaining[best]);
    remaining = remaining.filter((_, idx) => idx !== best);
  }
  return chosen;
}

/**
 * Nivel 2 (intermedio): distractores lo más cercanos posible.
 * Primero los pares de `confusions`, después por mayor profundidad compartida
 * (mismo género, familia, orden, clase, phylum). Empates al azar.
 */
export function closeDistractors(
  catalog: Catalog,
  item: Item,
  pool: Item[],
  rng: Rng = defaultRng,
  count = DISTRACTOR_COUNT,
): Item[] {
  const partners = confusionPartners(catalog, item.id);
  const scored = shuffle(candidates(item, pool), rng).map((c) => ({
    c,
    confusion: partners.has(c.id) ? 1 : 0,
    depth: sharedDepth(item, c),
  }));
  // sort es estable: tras barajar, los empates quedan en orden aleatorio
  scored.sort((a, b) => b.confusion - a.confusion || b.depth - a.depth);
  return scored.slice(0, count).map((s) => s.c);
}

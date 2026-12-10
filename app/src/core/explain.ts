import { getItem } from './catalog';
import {
  RANK_LABELS_ES,
  RANKS,
  deepestSharedRank,
  displayRank,
  sameAtRank,
  type Rank,
} from './taxonomy';
import type { Catalog, Confusion, Item } from './types';

export interface Explanation {
  correct: Item;
  chosen: Item;
  /** Rango compartido más profundo (null si no comparten ni el reino). */
  sharedRank: Rank | null;
  /** Frases en español con las diferencias, p. ej. "Clase: Trematodos (correcta) vs Cestodos (elegida)". */
  differences: string[];
  /** Ficha de confusión del catálogo, si existe para este par. */
  confusion?: Confusion;
}

function commonNames(item: Item): string {
  return item.common_names_es.length > 0 ? item.common_names_es.join(', ') : 'sin nombre común';
}

/** Explica en qué se diferencian la especie correcta y la elegida. */
export function explainMistake(catalog: Catalog, correctId: string, chosenId: string): Explanation {
  const correct = getItem(catalog, correctId);
  const chosen = getItem(catalog, chosenId);
  const sharedRank = deepestSharedRank(correct, chosen);

  const differences: string[] = [];
  if (correct.id !== chosen.id) {
    for (const rank of RANKS) {
      if (sameAtRank(correct, chosen, rank) !== false) continue; // iguales o sin datos
      const a = displayRank(correct, rank) ?? '?';
      const b = displayRank(chosen, rank) ?? '?';
      differences.push(`${RANK_LABELS_ES[rank]}: ${a} (correcta) vs ${b} (elegida)`);
    }
    if (correct.common_names_es.length > 0 || chosen.common_names_es.length > 0) {
      differences.push(
        `Nombre común: ${commonNames(correct)} (correcta) vs ${commonNames(chosen)} (elegida)`,
      );
    }
  }

  const confusion = catalog.confusions.find(
    (c) => c.items.includes(correct.id) && c.items.includes(chosen.id) && correct.id !== chosen.id,
  );
  return confusion
    ? { correct, chosen, sharedRank, differences, confusion }
    : { correct, chosen, sharedRank, differences };
}

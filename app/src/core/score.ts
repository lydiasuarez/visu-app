import type { QuestionResult } from './types';

export interface SessionScore {
  hits: number;
  misses: number;
  total: number;
  /** Porcentaje de aciertos, redondeado (0 si no hay respuestas). */
  pct: number;
}

/** Aciertos, fallos y porcentaje de una sesión (cada pregunta cuenta una vez). */
export function sessionScore(results: readonly QuestionResult[]): SessionScore {
  const total = results.length;
  const hits = results.filter((r) => r.correct).length;
  return { hits, misses: total - hits, total, pct: total ? Math.round((hits / total) * 100) : 0 };
}

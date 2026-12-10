import { describe, expect, it } from 'vitest';

import { sessionScore } from '../score';
import type { QuestionResult } from '../types';

const result = (correct: boolean) => ({ correct }) as QuestionResult;

describe('sessionScore', () => {
  it('cuenta aciertos y fallos y redondea el porcentaje', () => {
    expect(sessionScore([true, true, false].map(result))).toEqual({
      hits: 2,
      misses: 1,
      total: 3,
      pct: 67,
    });
  });

  it('todo bien es 100 %, todo mal 0 %, y 1 de 3 redondea a 33', () => {
    expect(sessionScore([true, true].map(result)).pct).toBe(100);
    expect(sessionScore([false].map(result)).pct).toBe(0);
    expect(sessionScore([true, false, false].map(result)).pct).toBe(33);
  });

  it('sin respuestas es 0 %, sin dividir entre cero', () => {
    expect(sessionScore([])).toEqual({ hits: 0, misses: 0, total: 0, pct: 0 });
  });
});

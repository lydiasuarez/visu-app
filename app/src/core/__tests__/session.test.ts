import { describe, expect, it } from 'vitest';

import { examItems } from '../catalog';
import { mulberry32 } from '../rng';
import { buildSession, checkChoice, choiceOptionState, setResultAt } from '../session';
import type { ChoiceQuestion, QuestionResult, WriteQuestion } from '../types';
import { REGION, loadCatalog } from './fixtures';

const catalog = loadCatalog();

describe('buildSession', () => {
  it('tamaño pedido e items distintos', () => {
    const qs = buildSession(catalog, { regionIds: [REGION], level: 1, size: 10 }, mulberry32(1));
    expect(qs).toHaveLength(10);
    expect(new Set(qs.map((q) => q.itemId)).size).toBe(10);
  });

  it('si el tema tiene menos items, devuelve todos; solo del tema', () => {
    const topicId = 'animales-ii-nematodos';
    const n = examItems(catalog, { regionIds: [REGION], topicId }).length;
    const qs = buildSession(
      catalog,
      { regionIds: [REGION], topicId, level: 2, size: 50 },
      mulberry32(2),
    );
    expect(qs).toHaveLength(n);
    for (const q of qs)
      expect(q.itemId.startsWith('ascaris') || q.itemId.startsWith('trichuris')).toBe(true);
    // distractores de otros temas de la región
    const opts = (qs[0] as ChoiceQuestion).options;
    expect(opts).toHaveLength(4);
  });

  it('determinista con semilla', () => {
    const o = { regionIds: [REGION], topicId: 'animales-i', level: 2 as const, size: 8 };
    expect(buildSession(catalog, o, mulberry32(9))).toEqual(
      buildSession(catalog, o, mulberry32(9)),
    );
    expect(buildSession(catalog, o, mulberry32(9))).not.toEqual(
      buildSession(catalog, o, mulberry32(10)),
    );
  });

  it('niveles 3 y 4 devuelven esqueletos de escritura', () => {
    const q3 = buildSession(
      catalog,
      { regionIds: [REGION], level: 3, size: 20 },
      mulberry32(3),
    ) as WriteQuestion[];
    for (const q of q3) {
      expect(q.kind).toBe('write');
      expect(Object.keys(q.given)).toHaveLength(1);
    }
    const q4 = buildSession(
      catalog,
      { regionIds: [REGION], level: 4, size: 5 },
      mulberry32(3),
    ) as WriteQuestion[];
    for (const q of q4) expect(q.given).toEqual({});
  });

  it('checkChoice', () => {
    const [q] = buildSession(
      catalog,
      { regionIds: [REGION], level: 1, size: 1 },
      mulberry32(4),
    ) as ChoiceQuestion[];
    expect(checkChoice(q, q.itemId)).toBe(true);
    expect(
      checkChoice(
        q,
        q.options.find((o) => o !== q.itemId)!,
      ),
    ).toBe(false);
  });
});

describe('choiceOptionState', () => {
  const q: ChoiceQuestion = {
    kind: 'choice',
    level: 1,
    itemId: 'ok',
    imageId: 'img',
    options: ['a', 'ok', 'b', 'c'],
  };
  const states = (selected: string | null, revealed: boolean) =>
    q.options.map((o) => choiceOptionState(q, o, selected, revealed));

  it('sin revelar solo marca la elegida, sin desvelar la correcta', () => {
    expect(states(null, false)).toEqual(['idle', 'idle', 'idle', 'idle']);
    expect(states('a', false)).toEqual(['selected', 'idle', 'idle', 'idle']);
    expect(states('ok', false)).toEqual(['idle', 'selected', 'idle', 'idle']);
  });

  it('al revelar un fallo marca la elegida como fallada y la correcta', () => {
    expect(states('a', true)).toEqual(['wrong', 'correct', 'dimmed', 'dimmed']);
  });

  it('al revelar un acierto solo marca la correcta', () => {
    expect(states('ok', true)).toEqual(['dimmed', 'correct', 'dimmed', 'dimmed']);
  });
});

describe('setResultAt', () => {
  const q: ChoiceQuestion = {
    kind: 'choice',
    level: 1,
    itemId: 'ok',
    imageId: 'img',
    options: ['a', 'ok'],
  };
  const answer = (id: string): QuestionResult => ({
    question: q,
    answeredItemId: id,
    correct: id === 'ok',
    ms: 1,
  });

  it('guardar dos veces la misma pregunta reemplaza la respuesta, no la duplica', () => {
    const once = setResultAt([], 0, answer('a'));
    const twice = setResultAt(once, 0, answer('ok'));
    expect(twice).toHaveLength(1);
    expect(twice[0].answeredItemId).toBe('ok');
    expect(once[0].answeredItemId).toBe('a'); // no muta la lista anterior
  });

  it('cada pregunta va en su posición', () => {
    const results = setResultAt(setResultAt([], 0, answer('a')), 1, answer('ok'));
    expect(results.map((r) => r.answeredItemId)).toEqual(['a', 'ok']);
  });
});

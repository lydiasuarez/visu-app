import { describe, expect, it } from 'vitest';

import { MAX_ANSWER_MS, MAX_ANSWER_TEXT, sessionToRows, type SessionToSave } from '../dbSession';
import type { ChoiceQuestion } from '../types';

const q = (itemId: string): ChoiceQuestion => ({
  kind: 'choice',
  level: 2,
  itemId,
  imageId: `img-${itemId}`,
  options: [itemId, 'otra', 'otra-mas', 'y-otra'],
});

const base: SessionToSave = {
  id: '6f1c2a5e-0000-4000-8000-000000000001',
  origin: 'practice',
  level: 2,
  feedback: 'end',
  topicId: 'animales-i',
  regionIds: ['andalucia'],
  questions: [q('a'), q('b'), q('c')],
  results: [],
  startedAt: new Date('2026-12-10T10:00:00Z'),
  finishedAt: new Date('2026-12-10T10:05:00Z'),
};

describe('sessionToRows', () => {
  it('convierte la sesión y cada respuesta con su posición', () => {
    const { session, answers } = sessionToRows({
      ...base,
      results: [
        { question: q('a'), answeredItemId: 'a', correct: true, ms: 1500.4 },
        undefined, // sin responder: no se guarda
        { question: q('c'), answeredItemId: 'otra', correct: false, ms: 900 },
      ],
    });
    expect(session).toEqual({
      id: base.id,
      origin: 'practice',
      level: 2,
      feedback: 'end',
      topic_id: 'animales-i',
      region_ids: ['andalucia'],
      question_count: 3,
      started_at: '2026-12-10T10:00:00.000Z',
      finished_at: '2026-12-10T10:05:00.000Z',
    });
    expect(answers.map((a) => [a.position, a.item_id, a.answered_item_id, a.correct])).toEqual([
      [0, 'a', 'a', true],
      [2, 'c', 'otra', false],
    ]);
    expect(answers[0]).toMatchObject({
      session_id: base.id,
      image_id: 'img-a',
      level: 2,
      options: ['a', 'otra', 'otra-mas', 'y-otra'],
      answered_text: null,
      ms: 1500,
    });
  });

  it('sin tema ni fin: null (y no envía user_id: lo pone la base de datos)', () => {
    const { session } = sessionToRows({ ...base, topicId: undefined, finishedAt: undefined });
    expect(session.topic_id).toBeNull();
    expect(session.finished_at).toBeNull();
    expect(session).not.toHaveProperty('user_id');
  });

  it('respeta los límites de la base de datos (si no, la subida fallaría siempre)', () => {
    const { answers } = sessionToRows({
      ...base,
      results: [
        { question: q('a'), answeredText: 'x'.repeat(500), correct: false, ms: 5 * MAX_ANSWER_MS },
        { question: q('b'), answeredItemId: 'b', correct: true, ms: -3 },
      ],
    });
    expect(answers[0].answered_text).toHaveLength(MAX_ANSWER_TEXT);
    expect(answers[0].ms).toBe(MAX_ANSWER_MS);
    expect(answers[1].ms).toBe(0);
  });

  it('las preguntas de escritura no tienen opciones', () => {
    const { answers } = sessionToRows({
      ...base,
      results: [
        {
          question: { kind: 'write', level: 4, itemId: 'a', imageId: 'img-a', given: {} },
          answeredText: 'Aa bb',
          correct: true,
          ms: 10,
        },
      ],
    });
    expect(answers[0]).toMatchObject({
      options: [],
      answered_text: 'Aa bb',
      answered_item_id: null,
      level: 4,
    });
  });
});

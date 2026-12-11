import { describe, expect, it } from 'vitest';

import { examItems, isPracticable } from '../catalog';
import { buildDemoSession, DEMO_SIZE } from '../demo';
import { mulberry32 } from '../rng';
import { loadCatalog } from './fixtures';

const catalog = loadCatalog();

describe('buildDemoSession', () => {
  it('son pocas preguntas, de nivel fácil y con especies distintas', () => {
    const { questions } = buildDemoSession(catalog, mulberry32(1));
    expect(questions).toHaveLength(DEMO_SIZE);
    expect(questions.every((q) => q.kind === 'choice' && q.level === 1)).toBe(true);
    expect(new Set(questions.map((q) => q.itemId)).size).toBe(DEMO_SIZE);
  });

  it('solo especies de examen con foto, y la foto es suya', () => {
    for (const q of buildDemoSession(catalog, mulberry32(2)).questions) {
      const item = catalog.items.find((i) => i.id === q.itemId)!;
      expect(isPracticable(item)).toBe(true);
      expect(item.image_ids).toContain(q.imageId);
      expect(q.options).toContain(q.itemId);
    }
  });

  it('cambia de una vez a otra', () => {
    const ids = (seed: number) =>
      buildDemoSession(catalog, mulberry32(seed)).questions.map((q) => q.itemId);
    expect(ids(3)).not.toEqual(ids(4));
  });

  it('da sus comunidades: con ellas, «repetir fallos» tiene opciones para elegir', () => {
    const demo = buildDemoSession(catalog, mulberry32(5));
    const pool = examItems(catalog, { regionIds: demo.regionIds });
    for (const q of demo.questions) expect(pool.map((i) => i.id)).toContain(q.itemId);
    expect(pool.length).toBeGreaterThan(3);
  });
});

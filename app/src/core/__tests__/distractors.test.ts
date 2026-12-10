import { describe, expect, it } from 'vitest';

import { examItems, getItem } from '../catalog';
import { closeDistractors, easyDistractors } from '../distractors';
import { mulberry32 } from '../rng';
import { buildChoiceQuestion } from '../session';
import { sameAtRank } from '../taxonomy';
import { REGION, loadCatalog } from './fixtures';

const catalog = loadCatalog();
const pool = examItems(catalog, { regionIds: [REGION] });

describe('nivel 1', () => {
  it('ningún distractor comparte phylum con la respuesta', () => {
    for (const item of pool) {
      for (let seed = 0; seed < 5; seed++) {
        const ds = easyDistractors(item, pool, mulberry32(seed));
        expect(ds).toHaveLength(3);
        for (const d of ds) expect(sameAtRank(item, d, 'phylum')).toBe(false);
      }
    }
  });

  it('los distractores son de phyla distintos entre sí', () => {
    for (const item of pool) {
      const ds = easyDistractors(item, pool, mulberry32(1));
      const phyla = new Set(ds.map((d) => d.taxonomy?.phylum));
      expect(phyla.size).toBe(3); // hay 6 phyla: siempre hay 3 distintos del correcto
    }
  });
});

describe('nivel 2', () => {
  it('Taenia solium incluye Taenia saginata (mismo género)', () => {
    for (let seed = 0; seed < 10; seed++) {
      const ids = closeDistractors(
        catalog,
        getItem(catalog, 'taenia-solium'),
        pool,
        mulberry32(seed),
      ).map((d) => d.id);
      expect(ids).toContain('taenia-saginata');
      expect(ids).toContain('echinococcus-granulosus'); // misma familia
    }
  });

  it('pares de mismo género: Cyanea y Sabella', () => {
    const c = closeDistractors(catalog, getItem(catalog, 'cyanea-capillata'), pool, mulberry32(3));
    expect(c.map((d) => d.id)).toContain('cyanea-lamarckii');
    const s = closeDistractors(catalog, getItem(catalog, 'sabella-pavonina'), pool, mulberry32(3));
    expect(s.map((d) => d.id)).toContain('sabella-spallanzanii');
  });

  it('las confusiones van primero', () => {
    const withConf = {
      ...catalog,
      confusions: [
        {
          id: 'x',
          items: ['taenia-solium', 'beroe-ovata'],
          differences: '',
          tips: [],
          origin: 'manual' as const,
        },
      ],
    };
    const ds = closeDistractors(withConf, getItem(catalog, 'taenia-solium'), pool, mulberry32(0));
    expect(ds[0].id).toBe('beroe-ovata');
    expect(ds.map((d) => d.id)).toContain('taenia-saginata');
  });
});

describe('buildChoiceQuestion', () => {
  it('4 opciones, sin duplicados, incluye la correcta, imagen del item, solo del pool', () => {
    const poolIds = new Set(pool.map((i) => i.id));
    for (const level of [1, 2] as const) {
      for (const item of pool) {
        const q = buildChoiceQuestion(catalog, item, level, pool, mulberry32(7));
        expect(q.options).toHaveLength(4);
        expect(new Set(q.options).size).toBe(4);
        expect(q.options).toContain(item.id);
        expect(item.image_ids).toContain(q.imageId);
        for (const id of q.options) expect(poolIds.has(id)).toBe(true);
      }
    }
  });

  it('pool pequeño → menos opciones', () => {
    const small = pool.slice(0, 2);
    const q = buildChoiceQuestion(catalog, small[0], 2, small, mulberry32(1));
    expect(q.options.sort()).toEqual(small.map((i) => i.id).sort());
  });

  it('determinista con semilla', () => {
    const item = getItem(catalog, 'aurelia-aurita');
    for (const level of [1, 2] as const) {
      const a = buildChoiceQuestion(catalog, item, level, pool, mulberry32(42));
      const b = buildChoiceQuestion(catalog, item, level, pool, mulberry32(42));
      expect(a).toEqual(b);
    }
  });
});

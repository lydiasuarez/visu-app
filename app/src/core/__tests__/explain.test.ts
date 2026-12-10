import { describe, expect, it } from 'vitest';

import { explainMistake } from '../explain';
import { loadCatalog } from './fixtures';

const catalog = loadCatalog();

describe('explainMistake', () => {
  it('Fasciola vs Taenia: comparten phylum, difieren desde la clase', () => {
    const e = explainMistake(catalog, 'fasciola-hepatica', 'taenia-solium');
    expect(e.correct.id).toBe('fasciola-hepatica');
    expect(e.chosen.id).toBe('taenia-solium');
    expect(e.sharedRank).toBe('phylum');
    expect(e.differences).toContain('Clase: Trematodos (correcta) vs Cestodos (elegida)');
    expect(e.differences).toContain('Género: Fasciola (correcta) vs Taenia (elegida)');
    expect(e.differences.some((d) => d.startsWith('Filo'))).toBe(false);
    expect(e.differences.some((d) => d.startsWith('Nombre común'))).toBe(true);
    expect(e.confusion).toBeUndefined();
  });

  it('mismo género', () => {
    const e = explainMistake(catalog, 'taenia-solium', 'taenia-saginata');
    expect(e.sharedRank).toBe('genus');
    expect(e.differences.every((d) => d.startsWith('Nombre común'))).toBe(true);
  });

  it('distinto phylum', () => {
    const e = explainMistake(catalog, 'aurelia-aurita', 'lumbricus-terrestris');
    expect(e.sharedRank).toBe('kingdom');
    expect(e.differences[0]).toBe('Filo: Cnidarios (correcta) vs Anélidos (elegida)');
  });

  it('incluye la confusión si existe', () => {
    const conf = {
      id: 'c1',
      items: ['taenia-solium', 'taenia-saginata'],
      differences: 'x',
      tips: [],
      origin: 'manual' as const,
    };
    const e = explainMistake(
      { ...catalog, confusions: [conf] },
      'taenia-saginata',
      'taenia-solium',
    );
    expect(e.confusion).toEqual(conf);
  });
});

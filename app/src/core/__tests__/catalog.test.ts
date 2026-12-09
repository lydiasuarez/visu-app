import { describe, expect, it } from 'vitest';
import { examItems, topicTree } from '../catalog';
import { REGION, loadCatalog } from './fixtures';

const catalog = loadCatalog();

describe('examItems', () => {
  it('excluye los items "problem"', () => {
    const items = examItems(catalog, { regionId: REGION });
    expect(items.length).toBe(catalog.items.filter((i) => i.status === 'exam').length);
    expect(items.every((i) => i.status === 'exam')).toBe(true);
    expect(items.map((i) => i.id)).not.toContain('anemonia-sulcata');
  });

  it('filtra por tema incluyendo subtemas', () => {
    const all = examItems(catalog, { regionId: REGION, topicId: 'animales' });
    expect(all.length).toBe(examItems(catalog, { regionId: REGION }).length);
    const ii = examItems(catalog, { regionId: REGION, topicId: 'animales-ii' });
    const plat = examItems(catalog, { regionId: REGION, topicId: 'animales-ii-platelmintos' });
    expect(plat.map((i) => i.id)).toContain('taenia-solium');
    expect(plat.every((i) => i.topic_ids.includes('animales-ii-platelmintos'))).toBe(true);
    expect(ii.map((i) => i.id)).toEqual(expect.arrayContaining(plat.map((i) => i.id)));
    expect(ii.some((i) => i.topic_ids.includes('animales-i-cnidarios'))).toBe(false);
  });

  it('región desconocida → vacío', () => {
    expect(examItems(catalog, { regionId: 'nowhere' })).toEqual([]);
  });
});

describe('topicTree', () => {
  it('raíz con subtemas y recuentos', () => {
    const tree = topicTree(catalog);
    expect(tree.map((n) => n.topic.id)).toEqual(['animales']);
    expect(tree[0].examCount).toBe(52);
    expect(tree[0].children.map((n) => n.topic.id)).toEqual(['animales-i', 'animales-ii']);
    const sum = tree[0].children.reduce((s, n) => s + n.examCount, 0);
    expect(sum).toBe(52);
  });
});

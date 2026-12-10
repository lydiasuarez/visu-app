import { describe, expect, it } from 'vitest';

import {
  examItems,
  findItem,
  parseSavedRegions,
  toggleRegion,
  topicDescendants,
  topicLabel,
  topicTree,
  withSpecies,
} from '../catalog';
import { REGION, loadCatalog } from './fixtures';
import type { TopicNode } from '../catalog';

const catalog = loadCatalog();

describe('examItems', () => {
  it('excluye los items "problem"', () => {
    const items = examItems(catalog, { regionIds: [REGION] });
    expect(items.length).toBe(catalog.items.filter((i) => i.status === 'exam').length);
    expect(items.every((i) => i.status === 'exam')).toBe(true);
    expect(items.map((i) => i.id)).not.toContain('anemonia-sulcata');
  });

  it('filtra por tema incluyendo subtemas', () => {
    const all = examItems(catalog, { regionIds: [REGION], topicId: 'animales' });
    expect(all.length).toBe(examItems(catalog, { regionIds: [REGION] }).length);
    const ii = examItems(catalog, { regionIds: [REGION], topicId: 'animales-ii' });
    const plat = examItems(catalog, { regionIds: [REGION], topicId: 'animales-ii-platelmintos' });
    expect(plat.map((i) => i.id)).toContain('taenia-solium');
    expect(plat.every((i) => i.topic_ids.includes('animales-ii-platelmintos'))).toBe(true);
    expect(ii.map((i) => i.id)).toEqual(expect.arrayContaining(plat.map((i) => i.id)));
    expect(ii.some((i) => i.topic_ids.includes('animales-i-cnidarios'))).toBe(false);
  });

  it('región desconocida → vacío', () => {
    expect(examItems(catalog, { regionIds: ['nowhere'] })).toEqual([]);
  });

  it('con varias comunidades suma las especies de todas, sin repetir', () => {
    const base = examItems(catalog, { regionIds: [REGION] });
    // Catálogo de prueba: una especie solo de otra comunidad y otra de las dos.
    const [onlyOther, both] = base;
    const multi = {
      ...catalog,
      items: catalog.items.map((i) =>
        i.id === onlyOther.id
          ? { ...i, regions: ['aragon'] }
          : i.id === both.id
            ? { ...i, regions: [REGION, 'aragon'] }
            : i,
      ),
    };
    const ids = (regionIds: string[]) =>
      examItems(multi, { regionIds })
        .map((i) => i.id)
        .sort();
    expect(ids(['aragon'])).toEqual([onlyOther.id, both.id].sort());
    expect(ids([REGION])).not.toContain(onlyOther.id);
    expect(ids([REGION])).toContain(both.id);
    expect(ids([REGION, 'aragon'])).toEqual(base.map((i) => i.id).sort());
  });
});

describe('toggleRegion', () => {
  const regions = [{ id: 'andalucia' }, { id: 'aragon' }, { id: 'asturias' }];
  const ordered = { ...catalog, regions: regions as typeof catalog.regions };

  it('marca y desmarca, siempre en el orden del catálogo', () => {
    // Se marcan en desorden: el resultado no depende del orden de los toques.
    const marked = toggleRegion(
      ordered,
      toggleRegion(ordered, ['asturias'], 'andalucia'),
      'aragon',
    );
    expect(marked).toEqual(['andalucia', 'aragon', 'asturias']);
    expect(toggleRegion(ordered, marked, 'aragon')).toEqual(['andalucia', 'asturias']);
  });
});

describe('parseSavedRegions', () => {
  const regions = [{ id: 'andalucia' }, { id: 'aragon' }] as typeof catalog.regions;
  const two = { ...catalog, regions };

  it('recupera lo guardado en el orden del catálogo, sin repetidos ni basura', () => {
    expect(
      parseSavedRegions(two, JSON.stringify(['aragon', 1, null, 'andalucia', 'aragon'])),
    ).toEqual(['andalucia', 'aragon']);
    expect(parseSavedRegions(two, JSON.stringify([REGION, 'nowhere']))).toEqual([REGION]);
  });

  it('sin nada guardado o con datos rotos, empieza sin comunidades', () => {
    expect(parseSavedRegions(catalog, null)).toEqual([]);
    expect(parseSavedRegions(catalog, '{roto')).toEqual([]);
    expect(parseSavedRegions(catalog, '"andalucia"')).toEqual([]);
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

  it('con comunidades, solo cuenta sus especies y se pueden quitar las ramas vacías', () => {
    const elsewhere = {
      ...catalog,
      items: catalog.items.map((i) =>
        i.topic_ids.some((t) => topicDescendants(catalog, 'animales-ii').has(t))
          ? { ...i, regions: ['otra'] }
          : i,
      ),
    };
    const tree = topicTree(elsewhere, [REGION]);
    const ii = tree[0].children.find((n) => n.topic.id === 'animales-ii');
    expect(ii?.examCount).toBe(0);
    const pruned = withSpecies(tree);
    expect(pruned[0].children.map((n) => n.topic.id)).toEqual(['animales-i']);
    expect(pruned[0].examCount).toBe(tree[0].children[0].examCount);
  });
});

describe('examItems y fotos', () => {
  it('una especie de examen sin foto no cuenta: no hay nada que reconocer', () => {
    const [first] = examItems(catalog, { regionIds: [REGION] });
    const noPhoto = {
      ...catalog,
      items: catalog.items.map((i) => (i.id === first.id ? { ...i, image_ids: [] } : i)),
    };
    const ids = examItems(noPhoto, { regionIds: [REGION] }).map((i) => i.id);
    expect(ids).not.toContain(first.id);
    expect(topicTree(noPhoto)[0].examCount).toBe(topicTree(catalog)[0].examCount - 1);
  });
});

describe('withSpecies', () => {
  const node = (id: string, examCount: number, children: TopicNode[] = []): TopicNode => ({
    topic: { id, name: id, block: 'b', parent_id: null, order: 0 },
    examCount,
    children,
  });

  it('quita ramas vacías a cualquier profundidad, también bloques enteros', () => {
    const tree = [node('A', 0), node('B', 3, [node('C', 3, [node('D', 0)]), node('E', 0)])];
    const ids = (nodes: TopicNode[]): unknown => nodes.map((n) => [n.topic.id, ids(n.children)]);
    expect(ids(withSpecies(tree))).toEqual([['B', [['C', []]]]]);
  });

  it('sin comunidades no cuenta nada; sin indicarlas, cuenta todas', () => {
    expect(topicTree(catalog, [])[0].examCount).toBe(0);
    expect(topicTree(catalog)[0].examCount).toBe(topicTree(catalog, [REGION])[0].examCount);
  });
});

describe('findItem y topicLabel', () => {
  it('no rompen con ids que no existen', () => {
    expect(findItem(catalog, 'no-existe')).toBeUndefined();
    expect(findItem(catalog, catalog.items[0].id)).toBe(catalog.items[0]);
    expect(topicLabel(catalog, 'animales')).toBe('Animales');
    expect(topicLabel(catalog)).toBe('Todo el temario');
    expect(topicLabel(catalog, 'no-existe')).toBe('Todo el temario');
  });
});

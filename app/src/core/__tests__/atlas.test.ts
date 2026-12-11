import { describe, expect, it } from 'vitest';

import {
  atlasBlocks,
  atlasGroups,
  atlasSections,
  lookalikes,
  normalizeText,
  searchItems,
  sheetPosition,
  taxonomyRows,
  topicLabel,
} from '../atlas';
import { examItems, getItem } from '../catalog';
import type { Catalog } from '../types';
import { REGION, loadCatalog } from './fixtures';

const catalog = loadCatalog();
const regions = [REGION];
const pool = examItems(catalog, { regionIds: regions });

describe('atlasBlocks', () => {
  it('lista los seis bloques y solo Animales tiene fichas hoy', () => {
    const blocks = atlasBlocks(catalog, regions);
    expect(blocks.map((b) => b.name)).toEqual([
      'Animales',
      'Plantas',
      'Hongos',
      'Rocas',
      'Minerales',
      'Fósiles',
    ]);
    const [animales, ...rest] = blocks;
    expect(animales).toMatchObject({ topicId: 'animales', count: pool.length });
    expect(rest.every((b) => b.count === 0 && b.topicId === null)).toBe(true);
  });

  it('cuenta solo las fichas de las comunidades elegidas', () => {
    expect(atlasBlocks(catalog, ['nowhere'])[0].count).toBe(0);
  });
});

describe('topicLabel', () => {
  it('separa el título del detalle por los dos puntos', () => {
    const topic = catalog.topics.find((t) => t.id === 'animales-i')!;
    expect(topicLabel(topic)).toEqual({ title: 'Animales I', detail: 'Poríferos y Cnidarios' });
  });

  it('sin dos puntos no hay detalle', () => {
    const topic = catalog.topics.find((t) => t.id === 'animales')!;
    expect(topicLabel(topic)).toEqual({ title: 'Animales', detail: null });
  });
});

describe('atlasGroups', () => {
  it('devuelve los subtemas en orden con sus fichas, que suman las del tema', () => {
    const groups = atlasGroups(catalog, 'animales', regions);
    expect(groups.map((g) => g.title)).toEqual(['Animales I', 'Animales II']);
    expect(groups.reduce((n, g) => n + g.count, 0)).toBe(pool.length);
  });

  it('oculta los subtemas sin fichas en las comunidades elegidas', () => {
    expect(atlasGroups(catalog, 'animales', ['nowhere'])).toEqual([]);
  });
});

describe('atlasSections', () => {
  const items = examItems(catalog, { regionIds: regions, topicId: 'animales-i-cnidarios' });

  it('A–Z: un solo bloque ordenado por nombre científico', () => {
    const [section, ...rest] = atlasSections(items, 'az');
    expect(rest).toEqual([]);
    expect(section.title).toBeNull();
    const names = section.items.map((i) => i.answer.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, 'es')));
  });

  it('por clase: grupos ordenados, cada uno con fichas de esa clase, sin perder ninguna', () => {
    const sections = atlasSections(items, 'class');
    expect(sections.length).toBeGreaterThan(1);
    const titles = sections.map((s) => s.title!);
    expect(titles).toEqual([...titles].sort((a, b) => a.localeCompare(b, 'es')));
    for (const s of sections) {
      expect(s.items.every((i) => i.taxonomy_es?.class === s.title)).toBe(true);
    }
    expect(sections.flatMap((s) => s.items)).toHaveLength(items.length);
  });

  it('sin fichas no hay secciones', () => {
    expect(atlasSections([], 'az')).toEqual([]);
  });
});

describe('searchItems', () => {
  it('quita tildes y mayúsculas', () => {
    expect(normalizeText('  Ténidos ')).toBe('tenidos');
  });

  it('encuentra por nombre científico, común (sin tildes) y por grupo', () => {
    expect(searchItems(pool, 'taenia').map((i) => i.id)).toEqual([
      'taenia-saginata',
      'taenia-solium',
    ]);
    expect(searchItems(pool, 'SOLITARIA').map((i) => i.id)).toContain('taenia-solium');
    expect(searchItems(pool, 'organo').map((i) => i.id)).toContain('tubipora-musica');
    // "Ténidos" es la familia: incluye también Echinococcus.
    expect(searchItems(pool, 'tenidos').map((i) => i.id)).toContain('echinococcus-granulosus');
  });

  it('pone antes las que empiezan por lo buscado que las que solo coinciden por grupo', () => {
    // "Hidra verde común" empieza por "hidr"; el resto son Hidrozoos (solo por su clase).
    const [first, ...rest] = searchItems(pool, 'hidr');
    expect(first.id).toBe('hydra-viridissima');
    expect(rest.map((i) => i.id)).toContain('physalia-physalis');
  });

  it('vacío o sin coincidencias → nada', () => {
    expect(searchItems(pool, '   ')).toEqual([]);
    expect(searchItems(pool, 'lince')).toEqual([]);
  });
});

describe('taxonomyRows', () => {
  it('da filo → familia solo en español, como el temario', () => {
    const rows = taxonomyRows(getItem(catalog, 'taenia-solium'));
    expect(rows.map((r) => r.label)).toEqual(['Filo', 'Clase', 'Orden', 'Familia']);
    expect(rows[3]).toMatchObject({ rank: 'family', name: 'Ténidos' });
  });

  it('todas las especies tienen su clasificación completa en español', () => {
    const incomplete = catalog.items.filter((i) => taxonomyRows(i).length < 4).map((i) => i.id);
    expect(incomplete).toEqual([]);
  });

  it('omite los rangos sin datos', () => {
    const item = { ...getItem(catalog, 'taenia-solium'), taxonomy: null, taxonomy_es: null };
    expect(taxonomyRows(item)).toEqual([]);
  });
});

describe('sheetPosition', () => {
  it('da la posición A–Z de la ficha dentro de su tema', () => {
    const pos = sheetPosition(catalog, getItem(catalog, 'taenia-solium'), regions)!;
    expect(pos.topic.id).toBe('animales-ii-platelmintos');
    const list = examItems(catalog, { regionIds: regions, topicId: pos.topic.id });
    expect(pos.total).toBe(list.length);
    expect(pos.index).toBe(pos.total); // "Taenia solium" es la última del tema
  });
});

describe('lookalikes', () => {
  it('sin confusiones del catálogo, sugiere primero las del mismo género', () => {
    const item = getItem(catalog, 'taenia-solium');
    const list = lookalikes(catalog, item, pool);
    expect(list[0]).toMatchObject({ sharedRank: 'genus' });
    expect(list[0].item.id).toBe('taenia-saginata');
    expect(list[1]).toMatchObject({ sharedRank: 'family' });
    expect(list.map((l) => l.item.id)).not.toContain(item.id);
    expect(list.length).toBeLessThanOrEqual(3);
  });

  it('solo sugiere especies de al menos la misma clase', () => {
    for (const l of lookalikes(catalog, getItem(catalog, 'beroe-ovata'), pool)) {
      expect(['class', 'order', 'family', 'genus']).toContain(l.sharedRank);
    }
  });

  it('las confusiones del catálogo van primero y traen su explicación', () => {
    const confusion = {
      id: 'c1',
      items: ['taenia-solium', 'velella-velella'],
      differences: 'Una es un parásito; la otra flota en el mar.',
      tips: [],
      origin: 'manual' as const,
    };
    const withConfusion: Catalog = { ...catalog, confusions: [confusion] };
    const [first, second] = lookalikes(withConfusion, getItem(catalog, 'taenia-solium'), pool);
    expect(first.item.id).toBe('velella-velella');
    expect(first.confusion).toEqual(confusion);
    expect(second.item.id).toBe('taenia-saginata');
    expect(second.confusion).toBeUndefined();
  });
});

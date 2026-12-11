import { describe, expect, it } from 'vitest';

import { examItems } from '../catalog';
import {
  buildDailyQuestion,
  DAILY_OPTIONS,
  dailyComparison,
  dailyGroup,
  dailyItem,
  dayKey,
  parseDailyRecord,
} from '../daily';
import { sharedDepth } from '../taxonomy';
import type { Catalog, Item } from '../types';
import { REGION, loadCatalog } from './fixtures';

const items = examItems(loadCatalog(), { regionIds: [REGION] });

describe('dailyItem', () => {
  it('es la misma especie todo el día, sin importar la hora ni el orden', () => {
    const morning = dailyItem(items, new Date(2026, 11, 10, 0, 5));
    const night = dailyItem([...items].reverse(), new Date(2026, 11, 10, 23, 55));
    expect(morning?.id).toBe(night?.id);
    expect(dayKey(new Date(2026, 0, 3))).toBe('2026-01-03');
  });

  it('va cambiando de un día a otro', () => {
    const month = Array.from({ length: 30 }, (_, d) => dailyItem(items, new Date(2026, 5, d + 1)));
    expect(new Set(month.map((i) => i?.id)).size).toBeGreaterThan(10);
  });

  it('sin especies no hay reto', () => {
    expect(dailyItem([], new Date())).toBeNull();
  });
});

describe('buildDailyQuestion', () => {
  const catalog = loadCatalog();

  it('dos opciones: la correcta y otra de las comunidades elegidas', () => {
    const mine = new Set(items.slice(0, 4).map((i) => i.id));
    const split = {
      ...catalog,
      items: catalog.items.map((i) => (mine.has(i.id) ? i : { ...i, regions: ['otra'] })),
    };
    const q = buildDailyQuestion(split, items[0].id, [REGION])!;
    expect(q.itemId).toBe(items[0].id);
    expect(q.options).toHaveLength(DAILY_OPTIONS);
    expect(q.options).toContain(items[0].id);
    for (const id of q.options) expect(mine.has(id)).toBe(true);
    expect(items[0].image_ids).toContain(q.imageId);
  });

  it('la otra opción es la que más se parece (el pariente más cercano)', () => {
    const target = items[0];
    const q = buildDailyQuestion(catalog, target.id, [REGION])!;
    const other = catalog.items.find((i) => i.id === q.options.find((id) => id !== target.id))!;
    const closest = Math.max(
      ...items.filter((i) => i.id !== target.id).map((i) => sharedDepth(target, i)),
    );
    expect(sharedDepth(target, other)).toBe(closest);
  });

  it('con una confusión del catálogo, la otra opción es su pareja', () => {
    const [a, b] = [items[0], items[items.length - 1]];
    const withPair = {
      ...catalog,
      confusions: [{ id: 'c', items: [a.id, b.id], differences: '', tips: [], origin: 'manual' }],
    } as Catalog;
    expect(buildDailyQuestion(withPair, a.id, [REGION])?.options.sort()).toEqual(
      [a.id, b.id].sort(),
    );
  });

  it('con una especie que no existe no hay pregunta', () => {
    expect(buildDailyQuestion(catalog, 'no-existe', [REGION])).toBeNull();
  });
});

describe('dailyItem sin fotos', () => {
  it('nunca elige una especie sin foto', () => {
    const noPhoto = items.map((i, n) => (n === 0 ? i : { ...i, image_ids: [] }));
    expect(dailyItem(noPhoto, new Date(2026, 3, 1))?.id).toBe(items[0].id);
    expect(dailyItem([{ ...items[0], image_ids: [] }], new Date())).toBeNull();
  });
});

describe('dailyGroup', () => {
  const catalog = loadCatalog();

  it('es el tema más concreto de la especie', () => {
    const item = items[0];
    const group = dailyGroup(catalog, item);
    const topic = catalog.topics.find((t) => t.name === group)!;
    expect(item.topic_ids).toContain(topic.id);
    // Ningún otro tema de la especie cuelga de este.
    expect(
      catalog.topics.some((t) => t.parent_id === topic.id && item.topic_ids.includes(t.id)),
    ).toBe(false);
  });

  it('sin temas conocidos no hay grupo', () => {
    expect(dailyGroup(catalog, { ...items[0], topic_ids: ['no-existe'] })).toBeNull();
  });
});

describe('dailyComparison', () => {
  const catalog = loadCatalog();
  const animal = (id: string, taxonomy: Partial<Record<string, string>>): Item =>
    ({ ...items[0], id, taxonomy, taxonomy_es: null }) as unknown as Item;
  const tax = (phylum: string, family: string) => ({
    kingdom: 'Animalia',
    phylum,
    class: `${phylum}-c`,
    order: `${phylum}-o`,
    family,
    genus: `${family}-g`,
  });
  const make = (a: Item, b: Item, confusion?: Catalog['confusions'][number]): Catalog => ({
    ...catalog,
    items: [a, b],
    confusions: confusion ? [confusion] : [],
  });

  it('tabla de filo a género y «Solo comparten el reino» si solo coinciden en el reino', () => {
    const c = dailyComparison(
      make(animal('a', tax('Annelida', 'F1')), animal('b', tax('Nematoda', 'F2'))),
      'a',
      'b',
    );
    expect(c.rows.map((r) => r.rank)).toEqual(['Filo', 'Clase', 'Orden', 'Familia', 'Género']);
    expect(c.rows[0]).toEqual({
      rank: 'Filo',
      correct: 'Annelida',
      chosen: 'Nematoda',
      italic: false,
    });
    expect(c.rows[4].italic).toBe(true); // el género, en latín
    expect(c.shared).toEqual({ text: 'Solo comparten el reino', name: 'Animalia', italic: false });
    expect(c.clue).toBeUndefined();
  });

  it('dice hasta dónde comparten si son parientes', () => {
    const b = { ...tax('Annelida', 'F1'), genus: 'otro' };
    const c = dailyComparison(make(animal('a', tax('Annelida', 'F1')), animal('b', b)), 'a', 'b');
    expect(c.shared).toEqual({ text: 'Comparten hasta la familia', name: 'F1', italic: false });
  });

  it('un dato que falta no cuenta como diferencia: dice «al menos»', () => {
    const a = tax('Annelida', 'F1');
    const b = { ...tax('Annelida', 'F1'), class: undefined, genus: 'otro' };
    const c = dailyComparison(make(animal('a', a), animal('b', b)), 'a', 'b');
    expect(c.shared.text).toBe('Comparten al menos hasta la familia');
  });

  it('mismo género: el nombre va en cursiva', () => {
    const b = { ...tax('Annelida', 'F1') };
    const c = dailyComparison(make(animal('a', tax('Annelida', 'F1')), animal('b', b)), 'a', 'b');
    expect(c.shared).toEqual({ text: 'Comparten hasta el género', name: 'F1-g', italic: true });
  });

  it('la pista visual sale de la ficha de confusión, solo si existe', () => {
    const pair = {
      id: 'p',
      items: ['a', 'b'],
      differences: ' Una es segmentada; la otra, lisa. ',
      tips: ['Mira los anillos'],
      origin: 'manual' as const,
    };
    const c = dailyComparison(
      make(animal('a', tax('A', 'F1')), animal('b', tax('B', 'F2')), pair),
      'a',
      'b',
    );
    expect(c.clue).toEqual({
      text: 'Una es segmentada; la otra, lisa.',
      tips: ['Mira los anillos'],
    });
  });
});

describe('parseDailyRecord', () => {
  const catalog = loadCatalog();
  const today = new Date(2026, 11, 11, 9);
  const question = buildDailyQuestion(catalog, items[0].id, [REGION])!;
  const record = {
    day: '2026-12-11',
    userId: 'u1',
    question,
    answeredItemId: items[0].id,
    correct: true,
  };

  it('devuelve el reto de hoy de esta cuenta', () => {
    expect(parseDailyRecord(catalog, JSON.stringify(record), today, 'u1')).toEqual(record);
  });

  it('el de otra cuenta (o sin cuenta) no vale', () => {
    expect(parseDailyRecord(catalog, JSON.stringify(record), today, 'u2')).toBeNull();
    expect(parseDailyRecord(catalog, JSON.stringify(record), today, null)).toBeNull();
  });

  it('el de otro día, roto o con especies que ya no existen no vale', () => {
    expect(
      parseDailyRecord(catalog, JSON.stringify(record), new Date(2026, 11, 12), 'u1'),
    ).toBeNull();
    expect(parseDailyRecord(catalog, '{roto', today, 'u1')).toBeNull();
    expect(parseDailyRecord(catalog, null, today, 'u1')).toBeNull();
    const gone = { ...record, answeredItemId: 'no-existe' };
    expect(parseDailyRecord(catalog, JSON.stringify(gone), today, 'u1')).toBeNull();
  });
});

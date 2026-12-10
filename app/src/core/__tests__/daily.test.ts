import { describe, expect, it } from 'vitest';

import { examItems } from '../catalog';
import { buildDailyQuestion, dailyItem, dayKey } from '../daily';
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

  it('las opciones salen solo de las comunidades elegidas e incluyen la correcta', () => {
    // Solo 4 especies (la del día incluida) siguen en la comunidad elegida.
    const mine = new Set(items.slice(0, 4).map((i) => i.id));
    const split = {
      ...catalog,
      items: catalog.items.map((i) => (mine.has(i.id) ? i : { ...i, regions: ['otra'] })),
    };
    const q = buildDailyQuestion(split, items[0].id, [REGION]);
    expect(q?.itemId).toBe(items[0].id);
    expect(q?.options).toContain(items[0].id);
    expect(new Set(q?.options)).toEqual(mine);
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

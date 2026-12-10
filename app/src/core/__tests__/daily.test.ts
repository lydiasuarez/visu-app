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

  it('pregunta por la especie del día con 4 opciones de las comunidades elegidas', () => {
    const item = items[0];
    const q = buildDailyQuestion(catalog, item.id, [REGION]);
    expect(q?.itemId).toBe(item.id);
    expect(q?.options).toHaveLength(4);
    const allowed = new Set(items.map((i) => i.id));
    expect(q?.options.every((id) => allowed.has(id))).toBe(true);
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

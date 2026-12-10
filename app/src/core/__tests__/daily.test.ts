import { describe, expect, it } from 'vitest';

import { examItems } from '../catalog';
import { dailyItem, dayKey } from '../daily';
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

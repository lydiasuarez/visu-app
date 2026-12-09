import { describe, expect, it } from 'vitest';

import { regionNames } from '@/components/format';
import { loadCatalog } from '@/core/__tests__/fixtures';

const catalog = loadCatalog();

describe('regionNames', () => {
  const regions = [
    { id: 'andalucia', name: 'Andalucía' },
    { id: 'aragon', name: 'Aragón' },
  ] as typeof catalog.regions;
  const multi = { ...catalog, regions };
  const item = { ...catalog.items[0], regions: ['andalucia', 'aragon'] };

  it('en la foto solo salen las comunidades que eligió el opositor', () => {
    expect(regionNames(multi, item)).toEqual(['Andalucía', 'Aragón']);
    expect(regionNames(multi, item, ['andalucia'])).toEqual(['Andalucía']);
  });
});

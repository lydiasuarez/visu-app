import { describe, expect, it } from 'vitest';

import { countOf, especies, fichas, regionNames, sizeNote } from '@/components/format';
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

describe('countOf', () => {
  it('usa el singular solo para 1 (también el 0 va en plural)', () => {
    expect(especies(1)).toBe('1 especie');
    expect(especies(0)).toBe('0 especies');
    expect(fichas(52)).toBe('52 fichas');
    expect(countOf(1, 'nueva', 'nuevas')).toBe('1 nueva');
  });
});

describe('sizeNote', () => {
  it('avisa solo si se piden más preguntas de las especies que hay', () => {
    expect(sizeNote(5, 30, 'Este tema')).toBe('Este tema tiene 5 especies: se usarán todas.');
    expect(sizeNote(1, 10, 'Tu temario')).toBe('Tu temario tiene 1 especie: se usará esa.');
    expect(sizeNote(30, 10, 'Este tema')).toBeNull();
    expect(sizeNote(10, 10, 'Este tema')).toBeNull();
    // Sin especies el botón de empezar ya está desactivado: no hay nada que avisar.
    expect(sizeNote(0, 10, 'Este tema')).toBeNull();
  });
});

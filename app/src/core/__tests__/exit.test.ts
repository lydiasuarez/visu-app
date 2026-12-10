import { describe, expect, it } from 'vitest';

import { sessionExit } from '../exit';

describe('sessionExit', () => {
  it('el reto del día vuelve al inicio aunque tenga tema', () => {
    expect(sessionExit('daily', 'x').route).toBe('/');
  });

  it('una práctica de un tema vuelve a la lista de temas', () => {
    expect(sessionExit('practice', 'aves')).toEqual({ route: '/temas', label: 'Volver a temas' });
  });

  it('una práctica sin tema (reto rápido) vuelve a Practicar', () => {
    expect(sessionExit('practice').route).toBe('/practicar');
  });
});

import { describe, expect, it } from 'vitest';

import { sessionExit } from '../exit';

describe('sessionExit', () => {
  it('el reto del día vuelve al inicio, con o sin tema', () => {
    const home = { route: '/', label: 'Volver al inicio' };
    expect(sessionExit('daily')).toEqual(home);
    expect(sessionExit('daily', 'x')).toEqual(home);
  });

  it('una práctica de un tema vuelve a la lista de temas', () => {
    expect(sessionExit('practice', 'aves')).toEqual({ route: '/temas', label: 'Volver a temas' });
  });

  it('una práctica sin tema (reto rápido) vuelve a Practicar', () => {
    expect(sessionExit('practice')).toEqual({ route: '/practicar', label: 'Volver a practicar' });
  });
});

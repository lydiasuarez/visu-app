/** De dónde salió la sesión: decide adónde se vuelve al terminar o salir. */
export type SessionOrigin = 'daily' | 'practice';

export interface SessionExit {
  route: '/' | '/temas' | '/practicar';
  label: string;
}

/**
 * Adónde vuelve el usuario: al inicio si era el reto del día, a la lista de
 * temas si eligió uno (viene de allí) y si no, a Practicar.
 */
export function sessionExit(origin: SessionOrigin, topicId?: string): SessionExit {
  if (origin === 'daily') return { route: '/', label: 'Volver al inicio' };
  if (topicId) return { route: '/temas', label: 'Volver a temas' };
  return { route: '/practicar', label: 'Volver a practicar' };
}

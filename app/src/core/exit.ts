/** De dónde salió la sesión: decide adónde se vuelve al terminar o salir. */
export type SessionOrigin = 'daily' | 'practice' | 'demo';

/** Las que se guardan en la cuenta (la demo no se guarda en ningún sitio). */
export type SavedOrigin = Exclude<SessionOrigin, 'demo'>;

export interface SessionExit {
  route: '/' | '/temas' | '/practicar' | '/acceso';
  label: string;
}

/**
 * Adónde vuelve el usuario: al inicio si era el reto del día, a la lista de
 * temas si eligió uno (viene de allí) y si no, a Practicar.
 */
export function sessionExit(origin: SessionOrigin, topicId?: string): SessionExit {
  if (origin === 'demo') return { route: '/acceso', label: 'Crear mi cuenta' };
  if (origin === 'daily') return { route: '/', label: 'Volver al inicio' };
  if (topicId) return { route: '/temas', label: 'Volver a temas' };
  return { route: '/practicar', label: 'Volver a practicar' };
}

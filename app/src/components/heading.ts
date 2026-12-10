/**
 * Encabezado con nivel, para que el lector de pantalla entienda la estructura:
 * 1 = título de la pantalla (el de la barra, o el principal si no hay barra),
 * 2 = cabeceras y secciones. Sin saltos de nivel (lo prueba e2e/encabezados).
 */
export function heading(level: 1 | 2) {
  return { role: 'heading', 'aria-level': level } as const;
}

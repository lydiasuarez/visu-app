import type { IconName } from '@/components/Icon';
import type { BlockId } from '@/core/atlas';

/** Icono de cada bloque del temario (como en el diseño). */
export const BLOCK_ICONS: Record<BlockId, IconName> = {
  animales: 'paw',
  plantas: 'leaf',
  hongos: 'mushroom',
  rocas: 'mountain',
  minerales: 'diamond',
  fosiles: 'fossil',
};

/** "1 ficha" / "52 fichas". */
export function fichas(count: number): string {
  return `${count} ${count === 1 ? 'ficha' : 'fichas'}`;
}

/** Parte una lista en filas de `size` elementos (cuadrículas de dos columnas). */
export function chunk<T>(list: readonly T[], size: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < list.length; i += size) rows.push(list.slice(i, i + size));
  return rows;
}

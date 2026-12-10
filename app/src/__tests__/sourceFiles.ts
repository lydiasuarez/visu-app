import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Carpeta `src/`. */
export const SRC = join(__dirname, '..');

/** Carpetas que no son código de la app: pruebas y catálogo generado. */
const SKIP = new Set(['__tests__', 'catalog']);

/** Archivos .ts/.tsx de la app, con su ruta relativa a `src/` y su código sin comentarios. */
export function sourceFiles(dir: string = SRC): { file: string; code: string }[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return SKIP.has(name) ? [] : sourceFiles(path);
    if (!/\.tsx?$/.test(name)) return [];
    return [{ file: relative(SRC, path), code: stripComments(readFileSync(path, 'utf8')) }];
  });
}

/** Quita comentarios `/* … *\/` y `// …` (los que no están dentro de una URL `://`). */
export function stripComments(code: string): string {
  return code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
}

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

import { colors } from '@/theme';

const SRC = join(__dirname, '..');
const PALETTE_DOC = join(SRC, '../../docs/paletas.md');

/** Archivos de interfaz (sin pruebas ni el catálogo generado). */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === '__tests__' || name === 'catalog' ? [] : sourceFiles(path);
    }
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

// Colores escritos a mano: #abc, #aabbcc, rgb()/rgba()/hsl() o nombres de color.
const HAND_WRITTEN =
  /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(|['"](?:white|black|red|green|blue|gray|grey)['"]/i;

describe('colores', () => {
  it('solo se escriben en theme.ts; el resto los importa de ahí', () => {
    const offenders = sourceFiles(SRC)
      // theme.ts define los colores; color.ts solo hace cálculos con ellos.
      .filter((file) => !['theme.ts', 'color.ts'].includes(relative(SRC, file)))
      .flatMap((file) =>
        readFileSync(file, 'utf8')
          .split('\n')
          .map((line, i) => ({ line, at: `${relative(SRC, file)}:${i + 1}` }))
          .filter(({ line }) => HAND_WRITTEN.test(line) && !line.trim().startsWith('*')),
      )
      .map(({ at, line }) => `${at}  ${line.trim()}`);
    expect(offenders).toEqual([]);
  });

  it('docs/paletas.md recoge todos los colores de la paleta en uso', () => {
    const doc = readFileSync(PALETTE_DOC, 'utf8');
    const missing = Object.entries(colors).filter(
      ([name, value]) => !doc.includes(`| \`${name}\` | \`${value}\` |`),
    );
    expect(missing).toEqual([]);
  });
});

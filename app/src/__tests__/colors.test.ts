import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { colors } from '@/theme';

import { SRC, sourceFiles, stripComments } from './sourceFiles';

const PALETTE_DOC = join(SRC, '../../docs/paletas.md');

// Cualquier forma de escribir un color a mano: #abc, rgb()/hsl()/hwb(),
// PlatformColor, o un texto entre comillas en una propiedad de color
// (salvo 'transparent').
const HAND_WRITTEN = [
  /#[0-9a-f]{3,8}\b/i,
  /\b(?:rgba?|hsla?|hwb)\s*\(/i,
  /\bPlatformColor\s*\(/,
  /\b(?:color|[a-z]+Color|colors)\s*[:=]\s*\{?\s*\[?\s*['"`](?!transparent['"`])[^'"`]+['"`]/,
];

function handWritten(code: string): boolean {
  return HAND_WRITTEN.some((re) => re.test(code));
}

describe('colores', () => {
  it('detecta las formas de escribir un color a mano (y no los comentarios)', () => {
    expect(handWritten("{ color: 'orange' }")).toBe(true);
    expect(handWritten('{ backgroundColor: `pink` }')).toBe(true);
    expect(handWritten("colors={['navy', x]}")).toBe(true);
    expect(handWritten("{ borderColor: '#abc' }")).toBe(true);
    expect(handWritten('hwb(0 0% 0%)')).toBe(true);
    expect(handWritten("{ backgroundColor: 'transparent' }")).toBe(false);
    expect(handWritten('{ color: colors.text }')).toBe(false);
    expect(handWritten(stripComments('// el #FFFFFF de antes\n/* rgb(1,2,3) */ x'))).toBe(false);
  });

  it('solo se escriben en theme.ts; el resto los importa de ahí', () => {
    const offenders = sourceFiles()
      .filter(({ file }) => file !== 'theme.ts')
      .flatMap(({ file, code }) =>
        code
          .split('\n')
          .map((line, i) => ({ line, at: `${file}:${i + 1}` }))
          .filter(({ line }) => handWritten(line)),
      )
      .map(({ at, line }) => `${at}  ${line.trim()}`);
    expect(offenders).toEqual([]);
  });

  it('docs/paletas.md recoge exactamente los colores de la paleta en uso', () => {
    const doc = readFileSync(PALETTE_DOC, 'utf8');
    const inUse = doc.slice(doc.indexOf('## Paleta en uso'), doc.indexOf('### Reglas de uso'));
    const rows = [...inUse.matchAll(/^\| `(\w+)` \| `([^`]+)` \|/gm)].map((m) => [m[1], m[2]]);
    expect(Object.fromEntries(rows)).toEqual(colors);
  });
});

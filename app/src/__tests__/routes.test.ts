import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

import { SRC } from './sourceFiles';

const APP = join(SRC, 'app');

/** Rutas de la pila raíz: cada archivo de src/app (las pestañas cuentan como "(tabs)"). */
function rootRoutes(dir: string = APP): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name.startsWith('(') ? [relative(APP, path)] : rootRoutes(path);
    }
    if (!name.endsWith('.tsx') || name.startsWith('_') || name.startsWith('+')) return [];
    return [relative(APP, path).replace(/\.tsx$/, '')];
  });
}

const layout = readFileSync(join(APP, '_layout.tsx'), 'utf8');
const protectedBlock = (guard: string) => {
  const start = layout.indexOf(`guard={${guard}}`);
  return start < 0 ? '' : layout.slice(start, layout.indexOf('</Stack.Protected>', start));
};
const declared = (block: string) =>
  [...block.matchAll(/<Stack\.Screen\s+name="([^"]+)"/g)].map((m) => m[1]);

describe('rutas protegidas', () => {
  it('sin comunidad elegida solo se puede ver la bienvenida; todo lo demás está protegido', () => {
    const withRegions = declared(protectedBlock('hasRegions'));
    const withoutRegions = declared(protectedBlock('!hasRegions'));
    expect(withoutRegions).toEqual(['bienvenida']);
    expect([...withRegions].sort()).toEqual(
      rootRoutes()
        .filter((r) => r !== 'bienvenida')
        .sort(),
    );
  });
});

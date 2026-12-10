import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

import { describe, expect, it } from 'vitest';

const SRC = join(__dirname, '..');

/** Los únicos archivos que saben de dónde vienen los datos (ver docs/08-…). */
const DATA_LAYER = [
  'core/bundled.ts',
  'session/store.ts',
  'session/account.ts',
  'session/cloud.ts',
  'session/remote.ts',
  'session/sync.ts',
];

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return name === '__tests__' || name === 'catalog' ? [] : sourceFiles(path);
    }
    return /\.tsx?$/.test(name) ? [path] : [];
  });
}

// Almacenamiento, red (también Supabase), JSON o el catálogo generado.
const DIRECT_ACCESS =
  /@supabase|async-storage|localStorage|\bfetch\(|expo-sqlite|expo-file-system|\.json['"]|catalog\/generated/;

describe('acceso a datos', () => {
  it('solo pasa por core/bundled.ts y session/ (store, account, cloud, remote, sync) (para cambiar a base de datos sin tocar pantallas)', () => {
    const offenders = sourceFiles(SRC)
      .map((file) => relative(SRC, file))
      .filter((file) => !DATA_LAYER.includes(file))
      .filter((file) => DIRECT_ACCESS.test(readFileSync(join(SRC, file), 'utf8')));
    expect(offenders).toEqual([]);
  });
});

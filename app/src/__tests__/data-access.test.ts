import { describe, expect, it } from 'vitest';

import { sourceFiles } from './sourceFiles';

/** Los únicos archivos que saben de dónde vienen los datos (ver docs/08-…). */
const DATA_LAYER = [
  'core/bundled.ts',
  'session/store.ts',
  'session/account.ts',
  'session/cloud.ts',
  'session/remote.ts',
  'session/sync.ts',
  'session/shareFile.ts',
  'session/shareFile.web.ts',
];

// Módulos de almacenamiento, red o datos que solo puede importar la capa de datos.
const FORBIDDEN_IMPORT =
  /^(?:@react-native-async-storage\/|expo-sqlite|expo-file-system|expo-secure-store|react-native-mmkv|axios|@supabase\/|@\/catalog\b|.*\/catalog\/|.*\.json$)/;
// APIs de navegador o de red usadas directamente.
const FORBIDDEN_API =
  /\b(?:fetch|XMLHttpRequest|WebSocket)\s*\(|\bnew\s+(?:XMLHttpRequest|WebSocket)\b|\b(?:localStorage|sessionStorage|indexedDB)\b/;

function importsOf(code: string): string[] {
  return [...code.matchAll(/(?:from\s+|require\(\s*|import\(\s*)['"]([^'"]+)['"]/g)].map(
    (m) => m[1],
  );
}

function accessesData(code: string): boolean {
  return importsOf(code).some((m) => FORBIDDEN_IMPORT.test(m)) || FORBIDDEN_API.test(code);
}

describe('acceso a datos', () => {
  it('detecta almacenamiento, red y JSON', () => {
    expect(
      accessesData("import AsyncStorage from '@react-native-async-storage/async-storage';"),
    ).toBe(true);
    expect(accessesData("import data from '../../assets/x.json';")).toBe(true);
    expect(accessesData("import { catalog } from '@/catalog/generated';")).toBe(true);
    expect(accessesData('await fetch (url)')).toBe(true);
    expect(accessesData('sessionStorage.getItem(k)')).toBe(true);
    expect(accessesData("import { getCatalog } from '@/core';")).toBe(false);
  });

  it('solo pasa por core/bundled.ts y session/ (store, account, cloud, remote, sync) (para cambiar a base de datos sin tocar pantallas)', () => {
    const offenders = sourceFiles()
      .filter(({ file }) => !DATA_LAYER.includes(file))
      .filter(({ code }) => accessesData(code))
      .map(({ file }) => file);
    expect(offenders).toEqual([]);
  });
});

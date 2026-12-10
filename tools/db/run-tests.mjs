#!/usr/bin/env node
// Ejecuta las pruebas pgTAP de supabase/tests/database/ en PGlite (PostgreSQL
// en WebAssembly, todo en memoria: sin Docker, sin red, sin Supabase).
//
//   1. Simulación mínima de Supabase (supabase-shim.sql).
//   2. Todas las migraciones de supabase/migrations/, en orden.
//   3. El catálogo real de catalog/ (lo mismo que seed.sql).
//   4. Cada prueba; falla si alguna línea TAP dice "not ok" o falta alguna.
//
// Con Docker y la CLI de Supabase, las mismas pruebas se pasan con `supabase test db`.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { PGlite } from '@electric-sql/pglite';
import { pgtap } from '@electric-sql/pglite-pgtap';

import { catalogToSql, readCatalog } from './catalog-sql.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const migrationsDir = join(root, 'supabase', 'migrations');
const testsDir = join(root, 'supabase', 'tests', 'database');

const sqlFiles = (dir, suffix) =>
  readdirSync(dir).filter((name) => name.endsWith(suffix)).sort();

/** Todas las celdas de texto devueltas (pgTAP devuelve una línea TAP por fila). */
function tapLines(results) {
  return results.flatMap((result) =>
    result.rows.flatMap((row) => Object.values(row).filter((value) => typeof value === 'string')),
  );
}

function check(name, lines) {
  const plan = lines.find((line) => /^1\.\.\d+$/.test(line));
  const oks = lines.filter((line) => /^ok \d+/.test(line)).length;
  const failures = lines.filter((line) => /^not ok \d+/.test(line) || line.startsWith('#'));
  const planned = plan ? Number(plan.slice(3)) : 0;
  const passed = planned > 0 && oks === planned && failures.length === 0;
  console.log(`${passed ? '✓' : '✗'} ${name} (${oks}/${planned})`);
  if (!passed) {
    lines.filter((line) => /^(not ok|#)/.test(line)).forEach((line) => console.log(`    ${line}`));
  }
  return passed;
}

const db = new PGlite({ extensions: { pgtap } });
await db.exec(readFileSync(join(here, 'supabase-shim.sql'), 'utf8'));
await db.exec('create extension pgtap with schema extensions;');
await db.exec('set search_path = "$user", public, extensions;');

for (const file of sqlFiles(migrationsDir, '.sql')) {
  try {
    await db.exec(readFileSync(join(migrationsDir, file), 'utf8'));
  } catch (error) {
    console.error(`✗ Falla la migración ${file}: ${error.message}`);
    process.exit(1);
  }
}
await db.exec(catalogToSql(readCatalog(join(root, 'catalog'))));
console.log('Migraciones y catálogo cargados.\n');

let allPassed = true;
for (const file of sqlFiles(testsDir, '.test.sql')) {
  try {
    const results = await db.exec(readFileSync(join(testsDir, file), 'utf8'));
    allPassed = check(file, tapLines(results)) && allPassed;
  } catch (error) {
    console.log(`✗ ${file}: ${error.message}`);
    await db.exec('rollback;').catch(() => {});
    allPassed = false;
  }
  await db.exec('reset role;');
}

await db.close();
console.log(allPassed ? '\nTodas las pruebas de la base de datos pasan.' : '\nHay pruebas que fallan.');
process.exit(allPassed ? 0 : 1);

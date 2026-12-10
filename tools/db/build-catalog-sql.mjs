#!/usr/bin/env node
// Genera el SQL que carga catalog/*.json en la base de datos.
//   node build-catalog-sql.mjs                 → supabase/seed.sql (local)
//   node build-catalog-sql.mjs --out fichero   → otro fichero (p. ej. para publicar)
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { catalogToSql, readCatalog } from './catalog-sql.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const outIndex = process.argv.indexOf('--out');
const out =
  outIndex > 0 ? resolve(process.argv[outIndex + 1]) : resolve(root, 'supabase', 'seed.sql');

const catalog = readCatalog(resolve(root, 'catalog'));
const header =
  '-- ARCHIVO GENERADO por tools/db/build-catalog-sql.mjs a partir de catalog/.\n' +
  '-- No editar a mano. Regenerar con: cd tools/db && npm run catalog-sql\n';
writeFileSync(out, header + catalogToSql(catalog));
console.log(`${out}: ${catalog.items.length} especies, ${catalog.images.length} fotos`);

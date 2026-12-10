// Convierte catalog/*.json en una sola llamada SQL a publish_catalog(...).
// Lo usan build-catalog-sql.mjs (seed.sql y publicación) y run-tests.mjs.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const PARTS = ['regions', 'topics', 'items', 'images', 'confusions'];
const TAG = '$catalog$';

/** El catálogo completo, con la misma forma que el tipo Catalog de la app. */
export function readCatalog(catalogDir) {
  const read = (name) => JSON.parse(readFileSync(join(catalogDir, `${name}.json`), 'utf8'));
  const catalog = { schema_version: read('schema_version').schema_version };
  for (const part of PARTS) catalog[part] = read(part);
  return catalog;
}

/** SQL que publica el catálogo (entre $catalog$…$catalog$, así no hay que escapar nada). */
export function catalogToSql(catalog) {
  const json = JSON.stringify(catalog);
  if (json.includes(TAG)) throw new Error(`El catálogo contiene "${TAG}"`);
  return `select public.publish_catalog(${TAG}${json}${TAG}::jsonb);\n`;
}

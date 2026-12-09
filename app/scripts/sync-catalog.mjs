#!/usr/bin/env node
// Copia el catálogo (../catalog, fuente de verdad generada por tools/importer)
// a assets/catalog/ y genera src/catalog/generated.ts con el catálogo y los
// require() estáticos de las imágenes (Metro solo empaqueta require estáticos).
// Sin dependencias. Salida determinista (todo ordenado).
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = resolve(appDir, '..', 'catalog');
const destDir = join(appDir, 'assets', 'catalog');
const generatedFile = join(appDir, 'src', 'catalog', 'generated.ts');

const JSON_FILES = ['schema_version', 'regions', 'topics', 'items', 'images', 'confusions'];

if (!existsSync(srcDir)) {
  console.error(`No existe el catálogo en ${srcDir}`);
  process.exit(1);
}

// Limpiar destino
rmSync(destDir, { recursive: true, force: true });
mkdirSync(destDir, { recursive: true });

// Copiar JSON
for (const name of JSON_FILES) {
  cpSync(join(srcDir, `${name}.json`), join(destDir, `${name}.json`));
}

// Copiar solo las imágenes referenciadas en images.json (y comprobar que existen)
const images = JSON.parse(readFileSync(join(srcDir, 'images.json'), 'utf8'));
const sorted = [...images].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
for (const img of sorted) {
  const from = join(srcDir, img.file);
  if (!existsSync(from)) {
    console.error(`Falta la imagen ${img.file} (${img.id})`);
    process.exit(1);
  }
  const to = join(destDir, img.file);
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to);
}

// Generar src/catalog/generated.ts
const requireLines = sorted.map(
  (img) => `  ${JSON.stringify(img.id)}: require(${JSON.stringify(`../../assets/catalog/${img.file}`)}),`,
);

const out = `// ARCHIVO GENERADO por scripts/sync-catalog.mjs. No editar a mano.
// Regenerar con: npm run sync-catalog
import type { Catalog } from '../core/types';
import schemaVersion from '../../assets/catalog/schema_version.json';
import regions from '../../assets/catalog/regions.json';
import topics from '../../assets/catalog/topics.json';
import items from '../../assets/catalog/items.json';
import images from '../../assets/catalog/images.json';
import confusions from '../../assets/catalog/confusions.json';

export const catalog: Catalog = {
  schema_version: schemaVersion.schema_version,
  regions: regions as Catalog['regions'],
  topics: topics as Catalog['topics'],
  items: items as Catalog['items'],
  images: images as Catalog['images'],
  confusions: confusions as Catalog['confusions'],
};

// require() estáticos: Metro los resuelve en tiempo de empaquetado.
export const imageSources: Record<string, number> = {
${requireLines.join('\n')}
};
`;

mkdirSync(dirname(generatedFile), { recursive: true });
writeFileSync(generatedFile, out);
console.log(`Catálogo sincronizado: ${JSON_FILES.length} JSON, ${sorted.length} imágenes -> assets/catalog/, src/catalog/generated.ts`);

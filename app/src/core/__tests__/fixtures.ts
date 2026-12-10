/// <reference types="node" />
// Carga el catálogo REAL desde ../catalog con fs (sin generated.ts ni require de imágenes).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { Catalog } from '../types';

const dir = fileURLToPath(new URL('../../../../catalog/', import.meta.url));
const read = (name: string) => JSON.parse(readFileSync(join(dir, `${name}.json`), 'utf8'));

export function loadCatalog(): Catalog {
  return {
    schema_version: read('schema_version').schema_version,
    regions: read('regions'),
    topics: read('topics'),
    items: read('items'),
    images: read('images'),
    confusions: read('confusions'),
  };
}

export const REGION = 'andalucia';

/**
 * Tipos del catálogo. Espejo de tools/importer/src/visu_importer/models.py
 * (fuente de verdad; esquema en catalog/schema/catalog.schema.json).
 */

export type ItemKind = 'species' | 'mineral' | 'rock' | 'fossil';
export type ItemStatus = 'exam' | 'problem';

export interface Source {
  file: string;
  page: number;
}

export interface Answer {
  name: string;
  genus: string | null;
  epithet: string | null;
}

export interface Taxonomy {
  kingdom: string | null;
  phylum: string | null;
  class: string | null;
  order: string | null;
  family: string | null;
  genus: string | null;
}

export interface TaxonomyEs {
  phylum: string | null;
  class: string | null;
  order: string | null;
  family: string | null;
}

export interface Problem {
  type: string;
  detail: string;
  proposed_name: string | null;
}

export interface Item {
  id: string;
  kind: ItemKind;
  status: ItemStatus;
  answer: Answer;
  name_in_source: string;
  common_names_es: string[];
  taxonomy: Taxonomy | null;
  taxonomy_es: TaxonomyEs | null;
  gbif_key: number | null;
  topic_ids: string[];
  regions: string[];
  image_ids: string[];
  sources: Source[];
  problems: Problem[];
  notes: string[];
}

export interface CatalogImage {
  id: string;
  item_id: string;
  file: string;
  width: number;
  height: number;
  sha256: string;
  phash: string;
  source: Source;
}

export interface Topic {
  id: string;
  name: string;
  block: string;
  parent_id: string | null;
  order: number;
}

export interface Region {
  id: string;
  name: string;
}

export interface Confusion {
  id: string;
  items: string[];
  differences: string;
  tips: string[];
  origin: 'manual' | 'detected';
}

export interface Catalog {
  schema_version: number;
  regions: Region[];
  topics: Topic[];
  items: Item[];
  images: CatalogImage[];
  confusions: Confusion[];
}

// ------------------------------------------------------------- ejercicios

export type Level = 1 | 2 | 3 | 4;

/** Pregunta de opción múltiple (niveles 1 y 2). */
export interface ChoiceQuestion {
  kind: 'choice';
  level: 1 | 2;
  itemId: string; // respuesta correcta
  imageId: string; // foto a mostrar
  options: string[]; // ids de Item, barajados, 4 (o menos si el catálogo no da para más)
}

/** Pregunta de escritura (niveles 3 y 4). Se implementará en la Etapa 3. */
export interface WriteQuestion {
  kind: 'write';
  level: 3 | 4;
  itemId: string;
  imageId: string;
  given: { genus?: string; epithet?: string }; // nivel 3: una parte dada
}

export type Question = ChoiceQuestion | WriteQuestion;

/**
 * Cuándo se corrige: `immediate`, en cuanto se elige una opción; `end`, solo
 * en los resultados (durante el test se elige y se pasa a la siguiente).
 */
export type FeedbackMode = 'immediate' | 'end';

export interface QuestionResult {
  question: Question;
  answeredItemId?: string; // choice
  answeredText?: string; // write
  correct: boolean;
  ms: number;
}

/** Generador de números aleatorios inyectable (tests deterministas). */
export type Rng = () => number;

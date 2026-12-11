import { describe, expect, it } from 'vitest';

import { catalogFromRows, type CatalogRows } from '../dbCatalog';
import type { Catalog } from '../types';
import { loadCatalog } from './fixtures';

/** Lo mismo que hace publish_catalog en la base de datos (JSON → filas). */
function rowsFromCatalog(catalog: Catalog): CatalogRows {
  return {
    schemaVersion: catalog.schema_version,
    regions: catalog.regions,
    topics: catalog.topics.map(({ order, ...t }) => ({ ...t, sort_order: order })),
    items: catalog.items.map((i) => ({
      id: i.id,
      kind: i.kind,
      status: i.status,
      answer_name: i.answer.name,
      answer_genus: i.answer.genus,
      answer_epithet: i.answer.epithet,
      name_in_source: i.name_in_source,
      common_names_es: i.common_names_es,
      taxonomy: i.taxonomy,
      taxonomy_es: i.taxonomy_es,
      gbif_key: i.gbif_key,
      sources: i.sources,
      problems: i.problems,
      notes: i.notes,
      published: true,
    })),
    itemTopics: catalog.items.flatMap((i) =>
      i.topic_ids.map((topic_id, position) => ({ item_id: i.id, topic_id, position })),
    ),
    itemRegions: catalog.items.flatMap((i) =>
      i.regions.map((region_id, position) => ({ item_id: i.id, region_id, position })),
    ),
    images: catalog.images.map((m) => ({
      ...m,
      position: catalog.items.find((i) => i.id === m.item_id)!.image_ids.indexOf(m.id),
      published: true,
    })),
    confusions: catalog.confusions.map(({ id, differences, tips, origin }) => ({
      id,
      differences,
      tips,
      origin,
    })),
    confusionItems: catalog.confusions.flatMap((c) =>
      c.items.map((item_id, position) => ({ confusion_id: c.id, item_id, position })),
    ),
  };
}

const shuffled = <T>(list: T[]): T[] => [...list].reverse();

/** El catálogo real tiene una comunidad y ninguna confusión: se añaden para probarlas. */
function richCatalog(): Catalog {
  const catalog = loadCatalog();
  const [a, b] = catalog.items;
  catalog.regions = [...catalog.regions, { id: 'murcia', name: 'Región de Murcia' }];
  a.regions = ['murcia', 'andalucia']; // orden del JSON, no alfabético
  catalog.confusions = [
    { id: 'z--conf', items: [b.id, a.id], differences: 'd', tips: ['t'], origin: 'manual' },
    { id: 'a--conf', items: [a.id, b.id], differences: '', tips: [], origin: 'detected' },
  ];
  return catalog;
}

describe('catalogFromRows', () => {
  const catalog = loadCatalog();

  it('el catálogo real pasa por la base de datos y vuelve igual', () => {
    expect(catalogFromRows(rowsFromCatalog(catalog))).toEqual(catalog);
  });

  it('conserva varias comunidades y confusiones en su orden', () => {
    const rich = richCatalog();
    rich.confusions.sort((x, y) => (x.id < y.id ? -1 : 1));
    expect(catalogFromRows(rowsFromCatalog(rich))).toEqual(rich);
  });

  it('no depende del orden en que lleguen las filas', () => {
    const rich = richCatalog();
    rich.confusions.sort((x, y) => (x.id < y.id ? -1 : 1));
    const rows = rowsFromCatalog(rich);
    const messy: CatalogRows = {
      schemaVersion: rows.schemaVersion,
      regions: shuffled(rows.regions),
      topics: shuffled(rows.topics),
      items: shuffled(rows.items),
      itemTopics: shuffled(rows.itemTopics),
      itemRegions: shuffled(rows.itemRegions),
      images: shuffled(rows.images),
      confusions: shuffled(rows.confusions),
      confusionItems: shuffled(rows.confusionItems),
    };
    expect(catalogFromRows(messy)).toEqual(rich);
  });

  it('deja fuera lo retirado (especies, sus fotos y confusiones que se quedan cojas)', () => {
    const rows = rowsFromCatalog(catalog);
    const [first, second] = rows.items;
    rows.items = rows.items.map((i) => (i.id === first.id ? { ...i, published: false } : i));
    rows.confusions = [{ id: 'c', differences: '', tips: [], origin: 'manual' }];
    rows.confusionItems = [
      { confusion_id: 'c', item_id: first.id, position: 0 },
      { confusion_id: 'c', item_id: second.id, position: 1 },
    ];
    const result = catalogFromRows(rows);
    expect(result.items.map((i) => i.id)).not.toContain(first.id);
    expect(result.images.some((m) => m.item_id === first.id)).toBe(false);
    expect(result.confusions).toEqual([]);
  });

  it('completa con null la taxonomía que venga a medias', () => {
    const rows = rowsFromCatalog(catalog);
    rows.items = [
      {
        ...rows.items[0],
        taxonomy: { genus: 'Aa' },
        taxonomy_es: {},
        problems: [{ type: 'other' }],
      },
    ];
    const [item] = catalogFromRows(rows).items;
    expect(item.taxonomy).toEqual({
      kingdom: null,
      phylum: null,
      class: null,
      order: null,
      family: null,
      genus: 'Aa',
    });
    expect(item.taxonomy_es).toEqual({ phylum: null, class: null, order: null, family: null });
    expect(item.problems).toEqual([{ type: 'other', detail: '', proposed_name: null }]);
  });
});

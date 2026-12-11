import { describe, expect, it } from 'vitest';

import { mulberry32 } from '../rng';
import {
  afterRetry,
  catalogFingerprint,
  MAX_UPLOAD_ATTEMPTS,
  dequeue,
  enqueue,
  isCatalogSnapshot,
  isUsableCatalog,
  needsCatalogDownload,
  ownedBy,
  parseCachedCatalog,
  parseOutbox,
  regionsAfterSignIn,
  uploadFailure,
  uuidV4,
  type OutboxEntry,
} from '../sync';
import { loadCatalog } from './fixtures';

const entry = (id: string, answers = 0, ownerId = 'ana'): OutboxEntry => ({
  ownerId,
  session: {
    id,
    origin: 'practice',
    level: 1,
    feedback: 'immediate',
    topic_id: null,
    region_ids: ['andalucia'],
    question_count: answers,
    started_at: '2026-12-10T10:00:00.000Z',
    finished_at: '2026-12-10T10:01:00.000Z',
  },
  answers: [],
});

describe('uuidV4', () => {
  it('tiene formato de uuid versión 4 y no se repite', () => {
    const rng = mulberry32(7);
    const ids = Array.from({ length: 200 }, () => uuidV4(rng));
    ids.forEach((id) =>
      expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/),
    );
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('cola de subida', () => {
  it('añade sin duplicar y quita lo ya subido', () => {
    let outbox = enqueue([], entry('a'));
    outbox = enqueue(outbox, entry('b'));
    outbox = enqueue(outbox, entry('a', 3)); // la misma sesión otra vez
    expect(outbox.map((e) => [e.session.id, e.session.question_count])).toEqual([
      ['b', 0],
      ['a', 3],
    ]);
    expect(dequeue(outbox, ['a']).map((e) => e.session.id)).toEqual(['b']);
  });

  it('cuenta los reintentos y descarta tras demasiados', () => {
    const once = afterRetry(entry('a'));
    expect(once?.attempts).toBe(1);
    expect(afterRetry({ ...entry('a'), attempts: MAX_UPLOAD_ATTEMPTS - 1 })).toBeNull();
  });

  it('solo se sube con la cuenta con la que se hizo', () => {
    const outbox = [entry('a', 0, 'ana'), entry('b', 0, 'bea')];
    expect(ownedBy(outbox, 'bea').map((e) => e.session.id)).toEqual(['b']);
  });

  it('lee lo guardado y descarta lo roto', () => {
    expect(parseOutbox(JSON.stringify([entry('a'), { session: {} }, 3]))).toHaveLength(1);
    expect(parseOutbox('{no es json')).toEqual([]);
    expect(parseOutbox(null)).toEqual([]);
    expect(parseOutbox('{"a":1}')).toEqual([]);
  });
});

describe('uploadFailure', () => {
  it('descarta los datos imposibles y reintenta lo demás', () => {
    expect(uploadFailure('23503')).toBe('drop'); // especie que no existe
    expect(uploadFailure('23514')).toBe('drop'); // fuera de rango
    expect(uploadFailure('22P02')).toBe('drop'); // formato no válido
    expect(uploadFailure('54000')).toBe('retry'); // cupo del día
    expect(uploadFailure('42501')).toBe('retry'); // sin permiso (aún)
    expect(uploadFailure('PGRST301')).toBe('retry'); // sesión caducada
    expect(uploadFailure('')).toBe('retry'); // sin red
    expect(uploadFailure(undefined)).toBe('retry');
    expect(uploadFailure('503')).toBe('retry'); // servidor caído
    expect(uploadFailure('PGRST204')).toBe('drop'); // app vieja: columna que ya no existe
    expect(uploadFailure('42703')).toBe('drop');
  });
});

describe('regionsAfterSignIn', () => {
  it('mandan las comunidades de la cuenta', () => {
    expect(regionsAfterSignIn(['murcia'], ['andalucia'])).toEqual({
      regionIds: ['andalucia'],
      upload: false,
    });
  });
  it('si la cuenta no tiene, se quedan las del móvil y se suben', () => {
    expect(regionsAfterSignIn(['murcia'], [])).toEqual({ regionIds: ['murcia'], upload: true });
    expect(regionsAfterSignIn([], [])).toEqual({ regionIds: [], upload: false });
  });
});

describe('needsCatalogDownload', () => {
  it('solo si la nube tiene otra versión', () => {
    expect(needsCatalogDownload(null, 3)).toBe(true);
    expect(needsCatalogDownload(2, 3)).toBe(true);
    expect(needsCatalogDownload(3, 3)).toBe(false);
    expect(needsCatalogDownload(3, null)).toBe(false); // sin red o nada publicado
    expect(needsCatalogDownload(4, 3)).toBe(false); // nunca hacia atrás
  });
});

describe('isUsableCatalog', () => {
  it('el catálogo real se puede usar', () => {
    expect(isUsableCatalog(loadCatalog())).toBe(true);
  });

  it('rechaza catálogos rotos o vacíos', () => {
    const noImages = loadCatalog();
    noImages.images = [];
    const unknownRegion = loadCatalog();
    unknownRegion.items[0].regions = ['atlantida'];
    const noExam = loadCatalog();
    noExam.items = noExam.items.filter((i) => i.status !== 'exam');
    const futureSchema = { ...loadCatalog(), schema_version: 2 };
    [noImages, unknownRegion, noExam, futureSchema].forEach((c) =>
      expect(isUsableCatalog(c)).toBe(false),
    );
  });
});

describe('copia del catálogo en el móvil', () => {
  const bundled = loadCatalog();
  const print = catalogFingerprint(bundled);
  const saved = (over: object = {}) =>
    JSON.stringify({ version: 4, bundled: print, catalog: bundled, ...over });

  it('la huella cambia si cambia el catálogo empaquetado', () => {
    const other = loadCatalog();
    other.items[0].common_names_es = ['Otro nombre'];
    expect(catalogFingerprint(loadCatalog())).toBe(print);
    expect(catalogFingerprint(other)).not.toBe(print);
  });

  it('vale solo si es de este catálogo empaquetado y está bien', () => {
    expect(parseCachedCatalog(saved(), print)?.version).toBe(4);
    expect(parseCachedCatalog(saved(), 'otra-version-de-la-app')).toBeNull();
    expect(parseCachedCatalog(saved({ version: '4' }), print)).toBeNull();
    expect(parseCachedCatalog(saved({ catalog: { ...bundled, images: [] } }), print)).toBeNull();
    expect(parseCachedCatalog('{roto', print)).toBeNull();
    expect(parseCachedCatalog(null, print)).toBeNull();
  });
});

describe('isCatalogSnapshot', () => {
  const lists = {
    regions: [],
    topics: [],
    items: [],
    itemTopics: [],
    itemRegions: [],
    images: [],
    confusions: [],
    confusionItems: [],
  };
  it('comprueba la forma de lo que devuelve get_catalog', () => {
    expect(isCatalogSnapshot({ version: 3, schemaVersion: 1, ...lists })).toBe(true);
    expect(isCatalogSnapshot({ version: null, schemaVersion: 1, ...lists })).toBe(false);
    expect(isCatalogSnapshot({ version: 3, schemaVersion: 1, ...lists, images: {} })).toBe(false);
    expect(isCatalogSnapshot(null)).toBe(false);
  });
});

/**
 * Reglas de sincronización con la base de datos (TypeScript puro, sin red).
 * Quien habla con Supabase es session/remote.ts; aquí solo se decide qué
 * hacer. Ver docs/09-base-de-datos.md («Sin conexión y sincronización»).
 */
import type { CatalogSnapshot } from './dbCatalog';
import type { AnswerRow, PracticeSessionRow } from './dbSession';
import type { Catalog, Rng } from './types';
import { defaultRng } from './rng';

/** Una sesión terminada, lista para subir (filas de practice_sessions y answers). */
export interface OutboxEntry {
  /** Id de la cuenta con la que se hizo: solo se sube con esa misma cuenta. */
  ownerId: string;
  /** Intentos fallidos por algo pasajero (para no reintentar para siempre). */
  attempts?: number;
  session: PracticeSessionRow;
  answers: AnswerRow[];
}

/** uuid v4 para las sesiones (lo crea el móvil; no es un secreto). */
export function uuidV4(rng: Rng = defaultRng): string {
  const hex = Array.from({ length: 32 }, () => Math.floor(rng() * 16).toString(16));
  hex[12] = '4';
  hex[16] = ((parseInt(hex[16], 16) & 0x3) | 0x8).toString(16);
  const s = hex.join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}

/** Añade una sesión a la cola de subida (si ya estaba, la sustituye). */
export function enqueue(outbox: readonly OutboxEntry[], entry: OutboxEntry): OutboxEntry[] {
  return [...outbox.filter((e) => e.session.id !== entry.session.id), entry];
}

/** Tras tantos fallos pasajeros seguidos, la sesión se descarta. */
export const MAX_UPLOAD_ATTEMPTS = 20;

/** Tras un fallo pasajero: la misma entrada con un intento más, o null si ya son demasiados. */
export function afterRetry(entry: OutboxEntry): OutboxEntry | null {
  const attempts = (entry.attempts ?? 0) + 1;
  return attempts >= MAX_UPLOAD_ATTEMPTS ? null : { ...entry, attempts };
}

/** Lo que se puede subir con esta cuenta (lo de otras cuentas no se sube nunca). */
export function ownedBy(outbox: readonly OutboxEntry[], userId: string): OutboxEntry[] {
  return outbox.filter((e) => e.ownerId === userId);
}

/** Quita de la cola las sesiones ya subidas (o descartadas). */
export function dequeue(outbox: readonly OutboxEntry[], sessionIds: readonly string[]): OutboxEntry[] {
  return outbox.filter((e) => !sessionIds.includes(e.session.id));
}

/** Lee la cola guardada en el móvil; si está rota, empieza vacía. */
export function parseOutbox(raw: string | null): OutboxEntry[] {
  if (!raw) return [];
  try {
    const saved: unknown = JSON.parse(raw);
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (e): e is OutboxEntry =>
        typeof e === 'object' &&
        e !== null &&
        typeof e.ownerId === 'string' &&
        typeof e.session?.id === 'string' &&
        Array.isArray(e.answers),
    );
  } catch {
    return [];
  }
}

/** Errores pasajeros: sin red, sesión caducada, sin permiso aún, cupo del día. */
const TRANSIENT = new Set(['', 'PGRST301', 'PGRST303', '42501', '54000']);

/**
 * Qué hacer si la base de datos rechaza una subida:
 * - `retry`: algo pasajero (ver TRANSIENT, o un fallo del servidor, 5xx/08xxx);
 *   se reintenta más tarde.
 * - `drop`: todo lo demás (especie que no existe, valor fuera de rango, una
 *   app vieja con columnas que ya no existen…). Reintentar no lo arregla y
 *   atascaría la cola para siempre.
 */
export function uploadFailure(code: string | undefined): 'drop' | 'retry' {
  if (code === undefined || TRANSIENT.has(code)) return 'retry';
  return /^(5\d\d|08|57P)/.test(code) ? 'retry' : 'drop';
}

/**
 * Comunidades al iniciar sesión: mandan las de la cuenta (nube). Si la cuenta
 * aún no tiene, se quedan las del móvil y se suben.
 */
export function regionsAfterSignIn(
  local: readonly string[],
  remote: readonly string[],
): { regionIds: string[]; upload: boolean } {
  if (remote.length > 0) return { regionIds: [...remote], upload: false };
  return { regionIds: [...local], upload: local.length > 0 };
}

/** ¿Hay que descargar el catálogo? Solo si la nube tiene una versión más nueva. */
export function needsCatalogDownload(local: number | null, remote: number | null): boolean {
  return remote !== null && (local === null || remote > local);
}

/**
 * ¿Se puede usar un catálogo descargado? Si algo no cuadra, la app sigue con
 * el que ya tiene (nunca se queda sin catálogo por una publicación rota).
 */
export function isUsableCatalog(catalog: Catalog, schemaVersion = 1): boolean {
  if (catalog.schema_version !== schemaVersion) return false;
  const regionIds = new Set(catalog.regions.map((r) => r.id));
  const topicIds = new Set(catalog.topics.map((t) => t.id));
  const imageIds = new Set(catalog.images.map((m) => m.id));
  return (
    catalog.items.some((item) => item.status === 'exam') &&
    catalog.items.every(
      (item) =>
        item.image_ids.length > 0 &&
        item.image_ids.every((id) => imageIds.has(id)) &&
        item.regions.every((id) => regionIds.has(id)) &&
        item.topic_ids.every((id) => topicIds.has(id)),
    )
  );
}

/**
 * Huella del catálogo empaquetado. Si la app se actualiza con otro catálogo,
 * la copia descargada antes (hecha sobre el anterior) deja de usarse.
 */
export function catalogFingerprint(catalog: Catalog): string {
  const text = JSON.stringify(catalog);
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = (Math.imul(hash, 33) ^ text.charCodeAt(i)) >>> 0;
  return `${text.length}-${hash.toString(16)}`;
}

/** Copia del catálogo descargado que se guarda en el móvil. */
export interface CachedCatalog {
  version: number;
  bundled: string; // catalogFingerprint del catálogo empaquetado de entonces
  catalog: Catalog;
}

/** Lee la copia guardada; solo vale si es de esta versión de la app y está bien. */
export function parseCachedCatalog(raw: string | null, bundled: string): CachedCatalog | null {
  if (!raw) return null;
  try {
    const saved = JSON.parse(raw) as Partial<CachedCatalog>;
    if (typeof saved.version !== 'number' || saved.bundled !== bundled || !saved.catalog) return null;
    return isUsableCatalog(saved.catalog) ? (saved as CachedCatalog) : null;
  } catch {
    return null;
  }
}

/** ¿Lo que ha devuelto get_catalog() tiene la forma esperada? */
export function isCatalogSnapshot(data: unknown): data is CatalogSnapshot {
  if (typeof data !== 'object' || data === null) return false;
  const d = data as Record<string, unknown>;
  const lists = ['regions', 'topics', 'items', 'itemTopics', 'itemRegions', 'images', 'confusions', 'confusionItems'];
  return (
    typeof d.version === 'number' &&
    typeof d.schemaVersion === 'number' &&
    lists.every((name) => Array.isArray(d[name]))
  );
}

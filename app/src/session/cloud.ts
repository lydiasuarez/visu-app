/**
 * Sincronización con la nube (la usan session/store.ts y account.ts):
 * - catálogo: copia en el móvil y descarga de versiones nuevas;
 * - cola de sesiones terminadas pendientes de subir (cada una con su cuenta);
 * - comunidades de la cuenta (con reintento si no se pudieron subir).
 * Las reglas (qué hacer en cada caso) están en core/sync.ts y se prueban allí.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getBundledCatalog, isBundledImage, replaceCatalog } from '@/core/bundled';
import { catalogFromRows } from '@/core/dbCatalog';
import {
  afterRetry,
  catalogFingerprint,
  dequeue,
  enqueue,
  isUsableCatalog,
  needsCatalogDownload,
  ownedBy,
  parseCachedCatalog,
  parseOutbox,
  regionsAfterSignIn,
  type CachedCatalog,
  type OutboxEntry,
} from '@/core/sync';

import {
  fetchCatalogSnapshot,
  fetchCatalogVersion,
  fetchUserRegions,
  imageUrl,
  prefetchImages,
  remoteEnabled,
  setUserRegions,
  uploadEntry,
} from './remote';

const OUTBOX_KEY = 'visu.outbox';
const CATALOG_KEY = 'visu.catalog';
const REGIONS_PENDING_KEY = 'visu.regionsPending';

// ------------------------------------------------------------- catálogo

let catalogVersion: number | null = null;
let bundledPrint: string | null = null;

function bundledFingerprint(): string {
  bundledPrint ??= catalogFingerprint(getBundledCatalog());
  return bundledPrint;
}

/** Copia descargada antes, si es de esta versión de la app y está bien (no la aplica). */
export async function readCachedCatalog(): Promise<CachedCatalog | null> {
  // Sin base de datos no se podrían ver sus fotos nuevas: mejor el empaquetado.
  if (!remoteEnabled) return null;
  try {
    return parseCachedCatalog(await AsyncStorage.getItem(CATALOG_KEY), bundledFingerprint());
  } catch {
    return null;
  }
}

/** Pone en uso un catálogo descargado. */
export function applyCatalog(cached: CachedCatalog): void {
  replaceCatalog(cached.catalog, imageUrl);
  catalogVersion = cached.version;
}

/**
 * Descarga el catálogo si hay una versión nueva, baja sus fotos nuevas y lo
 * guarda en el móvil. Solo lo pone en uso si `canApply()` (no a mitad de una
 * sesión); si no, se usará la próxima vez. Devuelve true si lo ha puesto en uso.
 */
export async function refreshCatalog(canApply: () => boolean): Promise<boolean> {
  const remote = await fetchCatalogVersion();
  if (!needsCatalogDownload(catalogVersion, remote)) return false;
  const snapshot = await fetchCatalogSnapshot();
  if (!snapshot || snapshot.version === null) return false;
  const catalog = catalogFromRows(snapshot);
  if (!isUsableCatalog(catalog)) return false;
  await prefetchImages(catalog.images.filter((m) => !isBundledImage(m.id)).map((m) => m.file));
  const cached: CachedCatalog = {
    version: snapshot.version,
    bundled: bundledFingerprint(),
    catalog,
  };
  await AsyncStorage.setItem(CATALOG_KEY, JSON.stringify(cached));
  if (!canApply()) return false;
  applyCatalog(cached);
  return true;
}

// ------------------------------------------------------------- cola de subida

/** Todas las operaciones sobre la cola van en fila, una detrás de otra (sin carreras). */
let outboxChain: Promise<unknown> = Promise.resolve();

function inOutboxQueue<T>(task: () => Promise<T>): Promise<T> {
  const run = outboxChain.then(task, task);
  outboxChain = run.catch(() => {});
  return run;
}

async function readOutbox(): Promise<OutboxEntry[]> {
  return parseOutbox(await AsyncStorage.getItem(OUTBOX_KEY));
}

async function writeOutbox(outbox: OutboxEntry[]): Promise<void> {
  await AsyncStorage.setItem(OUTBOX_KEY, JSON.stringify(outbox));
}

/** Guarda una sesión terminada en la cola (en el móvil) para subirla. */
export function queueSession(entry: OutboxEntry): Promise<void> {
  return inOutboxQueue(async () => writeOutbox(enqueue(await readOutbox(), entry)));
}

/**
 * Sube lo pendiente de esta cuenta, en orden; lo de otras cuentas que hubiera
 * en el móvil se descarta (nunca se sube a nombre de otra persona). Para en el
 * primer fallo pasajero y se reintenta en otra ocasión. Devuelve cuántas
 * sesiones quedan sin subir.
 */
export function flushOutbox(userId: string): Promise<number> {
  return inOutboxQueue(async () => {
    const outbox = await readOutbox();
    const others = outbox.filter((e) => e.ownerId !== userId); // se quedan: son de otra cuenta
    let mine = ownedBy(outbox, userId);
    for (const entry of [...mine]) {
      // Cada petición tiene su límite de tiempo (remote.ts): esto nunca se queda colgado.
      const result = await uploadEntry(entry).catch(() => 'retry' as const);
      if (result === 'retry') {
        const retried = afterRetry(entry); // tras demasiados intentos, se descarta
        mine = retried
          ? mine.map((e) => (e === entry ? retried : e))
          : dequeue(mine, [entry.session.id]);
        break;
      }
      mine = dequeue(mine, [entry.session.id]); // 'ok' o 'drop' (dato imposible)
    }
    await writeOutbox([...others, ...mine]);
    return mine.length;
  });
}

/** Sesiones de esta cuenta que aún no se han subido (lee directamente, sin esperar a la cola). */
export async function pendingSessions(userId: string): Promise<number> {
  return ownedBy(await readOutbox().catch(() => []), userId).length;
}

// ------------------------------------------------------------- comunidades

/** Al iniciar sesión: mandan las de la cuenta; si no tiene, se suben las del móvil. */
export async function regionsForSignIn(local: string[]): Promise<string[]> {
  const remote = await fetchUserRegions();
  if (remote === null) return local; // sin red: se queda lo del móvil
  const { regionIds, upload } = regionsAfterSignIn(local, remote);
  if (upload) await pushRegions(() => regionIds);
  return regionIds;
}

let regionsChain: Promise<unknown> = Promise.resolve();

/**
 * Guarda las comunidades en la cuenta, una subida detrás de otra (en orden) y
 * siempre con la lista más reciente (`latest()`). Si falla por algo pasajero,
 * queda pendiente y se reintenta al abrir la app.
 */
export function pushRegions(latest: () => string[]): Promise<void> {
  const run = regionsChain.then(async () => {
    const result = await setUserRegions(latest()).catch(() => 'retry' as const);
    if (result === 'retry') await AsyncStorage.setItem(REGIONS_PENDING_KEY, '1');
    else await AsyncStorage.removeItem(REGIONS_PENDING_KEY);
  });
  regionsChain = run.catch(() => {});
  return run.catch(() => {});
}

/** ¿Quedó un cambio de comunidades sin subir? */
export async function regionsPending(): Promise<boolean> {
  return (await AsyncStorage.getItem(REGIONS_PENDING_KEY).catch(() => null)) === '1';
}

// ------------------------------------------------------------- borrar del móvil

/** Al cerrar sesión o borrar la cuenta: nada del usuario queda en el móvil. */
export function clearLocalUserData(keys: string[]): Promise<void> {
  return inOutboxQueue(() =>
    AsyncStorage.multiRemove([...keys, OUTBOX_KEY, REGIONS_PENDING_KEY]).catch(() => {}),
  );
}

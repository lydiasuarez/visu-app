/**
 * Une el store con la nube: qué hacer al arrancar, al iniciar o terminar la
 * sesión de la cuenta y al acabar una sesión de práctica. Lo llama solo
 * session/store.ts, que le pasa cómo leer y cambiar su estado.
 */
import { getCatalog } from '@/core';
import { sessionToRows } from '@/core/dbSession';

import {
  flushOutbox,
  pushRegions,
  queueSession,
  refreshCatalog,
  regionsForSignIn,
  regionsPending,
} from './cloud';
import { onAuthChange, remoteEnabled } from './remote';
import type { StudySession, StudyState } from './store';

export interface StoreAccess {
  get(): StudyState;
  set(patch: Partial<StudyState>): void;
  setRegions(regionIds: string[], options: { push: boolean }): void;
  clearUserState(options: { keepPending: boolean }): Promise<void>;
}

const knownRegions = (ids: string[]) => {
  const known = new Set(getCatalog().regions.map((r) => r.id));
  return ids.filter((id) => known.has(id));
};

/** Al arrancar (con base de datos): avisos de la cuenta, catálogo nuevo y lo pendiente. */
export function startCloudSync(store: StoreAccess): void {
  onAuthChange((account, signedOut) => {
    const { userId, email } = store.get();
    if (signedOut) {
      // Sesión terminada sin pedirlo (caducada, cuenta borrada en otro sitio…):
      // fuera lo del usuario. Lo pendiente se queda: solo se subirá con su cuenta.
      if (userId) store.clearUserState({ keepPending: true }).catch(() => {});
      return;
    }
    if (!account) return;
    if (account.id === userId) {
      if (account.email !== email) store.set({ email: account.email });
      return;
    }
    // Si venía de la demo, esa sesión no es suya: fuera (no se guarda).
    const demo = store.get().session?.origin === 'demo';
    store.set({ userId: account.id, email: account.email, restoring: true, ...(demo ? { session: null } : {}) });
    onSignedIn(store, account.id).catch(() => {});
  });

  refreshCatalog(() => store.get().session === null)
    .then((applied) => {
      if (!applied) return;
      const { catalogVersion, regionIds } = store.get();
      store.set({ catalogVersion: catalogVersion + 1 });
      const valid = knownRegions(regionIds);
      if (valid.length !== regionIds.length) store.setRegions(valid, { push: true });
    })
    .catch(() => {});

  const { userId } = store.get();
  if (userId) {
    flushOutbox(userId).catch(() => {});
    regionsPending()
      .then((pending) => (pending ? pushRegions(() => store.get().regionIds) : undefined))
      .catch(() => {});
  }
}

/** Al iniciar sesión: comunidades de la cuenta y subida de lo pendiente. */
async function onSignedIn(store: StoreAccess, userId: string): Promise<void> {
  try {
    const regionIds = knownRegions(await regionsForSignIn(store.get().regionIds));
    if (regionIds.length > 0) store.setRegions(regionIds, { push: false });
  } finally {
    // Con o sin comunidades (o sin red), la app ya puede abrirse.
    if (store.get().userId === userId) store.set({ restoring: false });
  }
  await flushOutbox(userId);
}

/** Sesión de práctica terminada (con cuenta): a la cola del móvil y de ahí a la nube. */
export function saveFinishedSession(ownerId: string | null, session: StudySession): void {
  const { origin } = session;
  if (!remoteEnabled || !ownerId || origin === 'demo') return; // la demo no se guarda
  const rows = sessionToRows({
    id: session.uuid,
    origin,
    level: session.level,
    feedback: session.feedback,
    topicId: session.topicId,
    regionIds: session.regionIds,
    questions: session.questions,
    results: session.results,
    startedAt: new Date(session.startedAt),
    finishedAt: new Date(),
  });
  queueSession({ ownerId, ...rows })
    .then(() => flushOutbox(ownerId))
    .catch(() => {});
}

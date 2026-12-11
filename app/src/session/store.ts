/**
 * Estado de estudio. Las comunidades elegidas se guardan en el dispositivo
 * (sobreviven a recargar la página o cerrar la app); la sesión en curso, no.
 * Con cuenta, además se sincroniza con la nube (session/cloud.ts): las
 * sesiones terminadas se suben y el catálogo se actualiza solo.
 * Un store a nivel de módulo + useSyncExternalStore: no hace falta Provider y
 * cualquier pantalla puede leerlo o modificarlo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import {
  buildChoiceQuestion,
  buildDailyQuestion,
  buildDemoSession,
  buildSession,
  dayKey,
  examItems,
  getCatalog,
  parseDailyRecord,
  parseSavedRegions,
  setResultAt,
} from '@/core';
import type { DailyRecord, SessionOrigin } from '@/core';
import { uuidV4 } from '@/core/sync';
import type { ChoiceQuestion, FeedbackMode, QuestionResult } from '@/core/types';

import { applyCatalog, clearLocalUserData, pushRegions, readCachedCatalog } from './cloud';
import { remoteEnabled, storedAccount } from './remote';
import { saveFinishedSession, startCloudSync } from './sync';

export type ChoiceLevel = 1 | 2;

export interface StudySession {
  id: number;
  /** Id con el que se guarda en la nube (lo crea el móvil). */
  uuid: string;
  startedAt: number;
  origin: SessionOrigin;
  regionIds: string[];
  topicId?: string;
  level: ChoiceLevel;
  feedback: FeedbackMode;
  questions: ChoiceQuestion[];
  results: QuestionResult[];
}

export interface StudyState {
  /** false hasta leer lo guardado: antes no se sabe si ya eligió comunidades. */
  ready: boolean;
  /** Comunidades a las que se presenta (vacío = aún sin elegir). */
  regionIds: string[];
  session: StudySession | null;
  /** Cuenta con sesión iniciada (id y email); null = sin iniciar sesión. */
  userId: string | null;
  email: string | null;
  /**
   * Recién iniciada la sesión, mientras llegan las comunidades de la cuenta:
   * la raíz sigue en la pantalla de acceso (si no, se vería la bienvenida un instante).
   */
  restoring: boolean;
  /** Cambia cuando se pone en uso un catálogo descargado (para repintar). */
  catalogVersion: number;
  /** El reto del día ya respondido (para no repetirlo y volver a ver el resultado). */
  daily: DailyRecord | null;
}

let state: StudyState = {
  ready: false,
  regionIds: [],
  session: null,
  userId: null,
  email: null,
  restoring: false,
  catalogVersion: 0,
  daily: null,
};

const REGIONS_KEY = 'visu.regionIds';
const DAILY_KEY = 'visu.daily';
let loading: Promise<void> | null = null;

/** Si el almacenamiento no responde en este tiempo, se empieza sin lo guardado. */
const LOAD_TIMEOUT_MS = 2000;

/** Lo que tarde más que LOAD_TIMEOUT_MS (o falle) se da por vacío. */
function withTimeout<T>(promise: Promise<T>, fallback: T): Promise<T> {
  const timeout = new Promise<T>((resolve) => setTimeout(() => resolve(fallback), LOAD_TIMEOUT_MS));
  return Promise.race([promise.catch(() => fallback), timeout]);
}

/**
 * Lee lo guardado en el móvil (una sola vez): comunidades, cuenta y catálogo
 * descargado. Todo es local (no espera a la red) y cada lectura tiene su
 * propio límite: pase lo que pase, al terminar la app queda lista.
 */
export function loadSaved(): Promise<void> {
  loading ??= (async () => {
    const [rawRegions, rawDaily, account, cached] = await Promise.all([
      withTimeout(AsyncStorage.getItem(REGIONS_KEY), null),
      withTimeout(AsyncStorage.getItem(DAILY_KEY), null),
      withTimeout(storedAccount(), null),
      withTimeout(readCachedCatalog(), null),
    ]);
    // Antes de estar lista: aún no puede haber ninguna sesión en curso.
    if (cached) applyCatalog(cached);
    const regionIds = parseSavedRegions(getCatalog(), rawRegions);
    // Si ya eligió algo mientras tanto, no se pisa.
    if (!state.ready) {
      setState({
        ready: true,
        regionIds,
        daily: parseDailyRecord(getCatalog(), rawDaily, new Date(), account?.id ?? null),
        userId: account?.id ?? null,
        email: account?.email ?? null,
      });
    }
    if (remoteEnabled) {
      startCloudSync({
        get: () => state,
        set: setState,
        setRegions,
        clearUserState,
      });
    }
  })();
  return loading;
}

let nextSessionId = 1;
const listeners = new Set<() => void>();

function setState(patch: Partial<StudyState>): void {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): StudyState {
  return state;
}

/** Solo si ya se leyó lo guardado (para no repintar la raíz con cada cambio). */
export function useReady(): boolean {
  return useSyncExternalStore(subscribe, getReady, getReady);
}

function getReady(): boolean {
  return state.ready;
}

/**
 * Cuenta: `enabled` = hay base de datos configurada; `signedIn` = sesión
 * iniciada; `restoring` = entrando (llegan las comunidades de la cuenta).
 * Con `enabled && (!signedIn || restoring)` se muestra la pantalla de acceso.
 */
export function useAccount(): {
  enabled: boolean;
  signedIn: boolean;
  restoring: boolean;
  email: string | null;
} {
  const userId = useSyncExternalStore(subscribe, getUserId, getUserId);
  const email = useSyncExternalStore(subscribe, getEmail, getEmail);
  const restoring = useSyncExternalStore(subscribe, getRestoring, getRestoring);
  return { enabled: remoteEnabled, signedIn: userId !== null, restoring, email };
}

function getRestoring(): boolean {
  return state.restoring;
}

/** Id de la cuenta con sesión iniciada (null = ninguna). */
export function getUserId(): string | null {
  return state.userId;
}

/** Email de la cuenta con sesión iniciada (null = ninguna o sin email). */
export function getEmail(): string | null {
  return state.email;
}

function getInDemo(): boolean {
  return state.session?.origin === 'demo';
}

/** Si hay una demo en curso (la raíz deja abrir el test y su resumen sin cuenta). */
export function useInDemo(): boolean {
  return useSyncExternalStore(subscribe, getInDemo, getInDemo);
}

/** Si ya eligió alguna comunidad (la raíz decide con esto qué pantallas se pueden abrir). */
export function useHasRegions(): boolean {
  return useSyncExternalStore(subscribe, getHasRegions, getHasRegions);
}

function getHasRegions(): boolean {
  return state.regionIds.length > 0;
}

/** Hook de lectura del estado. */
export function useStudy(): StudyState {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Cambia las comunidades. Si cambian, la sesión en curso deja de valer. */
export function setRegions(regionIds: string[], options: { push?: boolean } = {}): void {
  const same =
    regionIds.length === state.regionIds.length &&
    regionIds.every((id) => state.regionIds.includes(id));
  setState(same ? { regionIds } : { regionIds, session: null });
  // Si no se puede guardar, la app sigue funcionando; solo se pedirá otra vez.
  AsyncStorage.setItem(REGIONS_KEY, JSON.stringify(regionIds)).catch(() => {});
  if (state.userId && options.push !== false) pushRegions(() => state.regionIds);
}

function onlyChoice(questions: ReturnType<typeof buildSession>): ChoiceQuestion[] {
  return questions.filter((q): q is ChoiceQuestion => q.kind === 'choice');
}

/** Crea una sesión nueva. Devuelve el número de preguntas generadas. */
export function startSession(params: {
  regionIds: string[];
  topicId?: string;
  level: ChoiceLevel;
  feedback: FeedbackMode;
  size: number;
}): number {
  const catalog = getCatalog();
  const questions = onlyChoice(buildSession(catalog, params));
  setState({
    session: {
      id: nextSessionId++,
      uuid: uuidV4(),
      startedAt: Date.now(),
      origin: 'practice',
      regionIds: params.regionIds,
      topicId: params.topicId,
      level: params.level,
      feedback: params.feedback,
      questions,
      results: [],
    },
  });
  return questions.length;
}

/**
 * Demo antes de registrarse: 5 preguntas fáciles con corrección al momento.
 * No se guarda en ningún sitio (ni en el móvil ni en la nube).
 */
export function startDemo(): number {
  const { regionIds, questions } = buildDemoSession(getCatalog());
  setState({
    session: {
      id: nextSessionId++,
      uuid: uuidV4(),
      startedAt: Date.now(),
      origin: 'demo',
      regionIds,
      level: 1,
      feedback: 'immediate',
      questions,
      results: [],
    },
  });
  return questions.length;
}

/** Al salir de la demo (vuelta al acceso): se descarta y ya no abre nada más. */
export function endDemo(): void {
  if (state.session?.origin === 'demo') setState({ session: null });
}

/** Reto del día: una sola pregunta (nivel fácil, corrección al momento). */
export function startDaily(itemId: string): boolean {
  const question = buildDailyQuestion(getCatalog(), itemId, state.regionIds);
  if (!question) return false;
  setState({
    session: {
      id: nextSessionId++,
      uuid: uuidV4(),
      startedAt: Date.now(),
      origin: 'daily',
      regionIds: state.regionIds,
      level: 1,
      feedback: 'immediate',
      questions: [question],
      results: [],
    },
  });
  return true;
}

/** Nueva sesión solo con las especies falladas en la sesión actual. */
export function repeatMistakes(): number {
  const current = state.session;
  if (!current) return 0;
  const catalog = getCatalog();
  const pool = examItems(catalog, { regionIds: current.regionIds });
  const failedIds = [
    ...new Set(current.results.filter((r) => !r.correct).map((r) => r.question.itemId)),
  ];
  const questions = failedIds
    .map((id) => catalog.items.find((item) => item.id === id))
    .filter((item) => item !== undefined)
    .map((item) => buildChoiceQuestion(catalog, item, current.level, pool))
    .sort(() => Math.random() - 0.5);
  setState({
    session: {
      ...current,
      id: nextSessionId++,
      uuid: uuidV4(),
      startedAt: Date.now(),
      questions,
      results: [],
    },
  });
  return questions.length;
}

/** Guarda la respuesta de la pregunta `index` (una sola por pregunta). */
export function recordResult(index: number, result: QuestionResult): void {
  const current = state.session;
  if (!current) return;
  const session = { ...current, results: setResultAt(current.results, index, result) };
  setState({ session });
  const answered = session.results.filter((r) => r !== undefined).length;
  if (answered === session.questions.length) saveFinishedSession(state.userId, session);
  if (session.origin === 'daily' && result.question.kind === 'choice' && result.answeredItemId) {
    rememberDaily({
      day: dayKey(new Date(session.startedAt)),
      userId: state.userId,
      question: result.question,
      answeredItemId: result.answeredItemId,
      correct: result.correct,
    });
  }
}

function rememberDaily(daily: DailyRecord): void {
  setState({ daily });
  AsyncStorage.setItem(DAILY_KEY, JSON.stringify(daily)).catch(() => {});
}

function getDaily(): DailyRecord | null {
  return state.daily;
}

/** El reto guardado, si es de `day` y de la cuenta actual. */
function dailyFor(day: string): DailyRecord | null {
  const daily = state.daily;
  return daily && daily.day === day && daily.userId === state.userId ? daily : null;
}

/**
 * El reto de `day` si ya se respondió (null: aún no, es de otro día o de otra
 * cuenta). La pantalla pasa el día para repintarse cuando cambia.
 */
export function useDailyDone(day: string): DailyRecord | null {
  useSyncExternalStore(subscribe, getDaily, getDaily);
  useSyncExternalStore(subscribe, getUserId, getUserId);
  return dailyFor(day);
}

/**
 * Vuelve a abrir el resultado del reto de hoy sin repetirlo (la sesión ya
 * respondida, que no se vuelve a guardar). false si hoy aún no se ha hecho.
 */
export function reopenDaily(): boolean {
  const daily = dailyFor(dayKey(new Date()));
  if (!daily) return false;
  setState({
    session: {
      id: nextSessionId++,
      uuid: uuidV4(),
      startedAt: Date.now(),
      origin: 'daily',
      regionIds: state.regionIds,
      level: 1,
      feedback: 'immediate',
      questions: [daily.question],
      results: [
        {
          question: daily.question,
          answeredItemId: daily.answeredItemId,
          correct: daily.correct,
          ms: 0,
        },
      ],
    },
  });
  return true;
}

/**
 * Al cerrar sesión o borrar la cuenta (session/account.ts): nada del usuario
 * queda en el móvil ni en pantalla.
 */
export async function clearUserState(options: { keepPending?: boolean } = {}): Promise<void> {
  setState({
    userId: null,
    email: null,
    restoring: false,
    regionIds: [],
    session: null,
    daily: null,
  });
  if (options.keepPending) {
    await AsyncStorage.multiRemove([REGIONS_KEY, DAILY_KEY]).catch(() => {});
  } else await clearLocalUserData([REGIONS_KEY, DAILY_KEY]);
}

/**
 * Estado de estudio. Las comunidades elegidas se guardan en el dispositivo
 * (sobreviven a recargar la página o cerrar la app); la sesión, no. Un store a nivel de módulo + useSyncExternalStore: no hace falta Provider y
 * cualquier pantalla puede leerlo o modificarlo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import {
  buildChoiceQuestion,
  buildDailyQuestion,
  buildSession,
  examItems,
  getCatalog,
  parseSavedRegions,
  setResultAt,
} from '@/core';
import type { SessionOrigin } from '@/core';
import type { ChoiceQuestion, FeedbackMode, QuestionResult } from '@/core/types';

export type ChoiceLevel = 1 | 2;

export interface StudySession {
  id: number;
  origin: SessionOrigin;
  regionIds: string[];
  topicId?: string;
  level: ChoiceLevel;
  feedback: FeedbackMode;
  questions: ChoiceQuestion[];
  results: QuestionResult[];
}

interface StudyState {
  /** false hasta leer lo guardado: antes no se sabe si ya eligió comunidades. */
  ready: boolean;
  /** Comunidades a las que se presenta (vacío = aún sin elegir). */
  regionIds: string[];
  session: StudySession | null;
}

let state: StudyState = { ready: false, regionIds: [], session: null };

const REGIONS_KEY = 'visu.regionIds';
let loading: Promise<void> | null = null;

/** Si el almacenamiento no responde en este tiempo, se empieza sin lo guardado. */
const LOAD_TIMEOUT_MS = 2000;

/**
 * Lee las comunidades guardadas (una sola vez). Pase lo que pase (error,
 * datos rotos o sin respuesta), al terminar la app queda lista: nunca en blanco.
 */
export function loadSaved(): Promise<void> {
  loading ??= (async () => {
    let regionIds: string[] = [];
    try {
      const timeout = new Promise<null>((resolve) =>
        setTimeout(() => resolve(null), LOAD_TIMEOUT_MS),
      );
      const raw = await Promise.race([AsyncStorage.getItem(REGIONS_KEY), timeout]);
      regionIds = parseSavedRegions(getCatalog(), raw);
    } catch {
      // Sin datos guardados: se vuelve a pedir la comunidad.
    } finally {
      // Si ya eligió algo mientras tanto, no se pisa.
      if (!state.ready) setState({ ready: true, regionIds });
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
export function setRegions(regionIds: string[]): void {
  const same =
    regionIds.length === state.regionIds.length &&
    regionIds.every((id) => state.regionIds.includes(id));
  setState(same ? { regionIds } : { regionIds, session: null });
  // Si no se puede guardar, la app sigue funcionando; solo se pedirá otra vez.
  AsyncStorage.setItem(REGIONS_KEY, JSON.stringify(regionIds)).catch(() => {});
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

/** Reto del día: una sola pregunta (nivel fácil, corrección al momento). */
export function startDaily(itemId: string): boolean {
  const question = buildDailyQuestion(getCatalog(), itemId, state.regionIds);
  if (!question) return false;
  setState({
    session: {
      id: nextSessionId++,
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
    session: { ...current, id: nextSessionId++, questions, results: [] },
  });
  return questions.length;
}

/** Guarda la respuesta de la pregunta `index` (una sola por pregunta). */
export function recordResult(index: number, result: QuestionResult): void {
  const current = state.session;
  if (!current) return;
  setState({ session: { ...current, results: setResultAt(current.results, index, result) } });
}

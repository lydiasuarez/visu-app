/**
 * Estado de estudio. Las comunidades elegidas se guardan en el dispositivo
 * (sobreviven a recargar la página o cerrar la app); la sesión, no. Un store a nivel de módulo + useSyncExternalStore: no hace falta Provider y
 * cualquier pantalla puede leerlo o modificarlo.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

import {
  buildChoiceQuestion,
  buildSession,
  examItems,
  getCatalog,
  parseSavedRegions,
  setResultAt,
} from '@/core';
import type { ChoiceQuestion, FeedbackMode, QuestionResult } from '@/core/types';

export type ChoiceLevel = 1 | 2;

export interface StudySession {
  id: number;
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

/** Lee las comunidades guardadas (una sola vez). Si falla, se empieza sin ellas. */
export function loadSaved(): Promise<void> {
  loading ??= AsyncStorage.getItem(REGIONS_KEY)
    .catch(() => null)
    .then((raw) => setState({ ready: true, regionIds: parseSavedRegions(getCatalog(), raw) }));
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

/**
 * Estado de estudio en memoria (sin persistencia: llegará en la Etapa 4).
 * Un store a nivel de módulo + useSyncExternalStore: no hace falta Provider y
 * cualquier pantalla puede leerlo o modificarlo.
 */
import { useSyncExternalStore } from 'react';

import { buildChoiceQuestion, buildSession, examItems, getCatalog } from '@/core';
import type { ChoiceQuestion, QuestionResult } from '@/core/types';

export type ChoiceLevel = 1 | 2;

export interface StudySession {
  id: number;
  regionId: string;
  topicId?: string;
  level: ChoiceLevel;
  questions: ChoiceQuestion[];
  results: QuestionResult[];
}

interface StudyState {
  regionId: string | null;
  session: StudySession | null;
}

let state: StudyState = { regionId: null, session: null };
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

export function setRegion(regionId: string | null): void {
  setState({ regionId });
}

function onlyChoice(questions: ReturnType<typeof buildSession>): ChoiceQuestion[] {
  return questions.filter((q): q is ChoiceQuestion => q.kind === 'choice');
}

/** Crea una sesión nueva. Devuelve el número de preguntas generadas. */
export function startSession(params: {
  regionId: string;
  topicId?: string;
  level: ChoiceLevel;
  size: number;
}): number {
  const catalog = getCatalog();
  const questions = onlyChoice(buildSession(catalog, params));
  setState({
    session: {
      id: nextSessionId++,
      regionId: params.regionId,
      topicId: params.topicId,
      level: params.level,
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
  const pool = examItems(catalog, { regionId: current.regionId });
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

export function recordResult(result: QuestionResult): void {
  const current = state.session;
  if (!current) return;
  setState({ session: { ...current, results: [...current.results, result] } });
}

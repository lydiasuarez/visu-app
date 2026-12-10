/**
 * Una sesión de práctica de la app → filas de practice_sessions y answers
 * (supabase/migrations/…_sesiones_y_respuestas.sql). TypeScript puro.
 *
 * user_id no se envía: la base de datos pone el del usuario conectado.
 * Cada respuesta se identifica por (session_id, position), así que subir la
 * misma sesión dos veces no duplica nada. Ver docs/09-base-de-datos.md.
 */
import type { SessionOrigin } from './exit';
import type { FeedbackMode, Level, Question, QuestionResult } from './types';

export interface PracticeSessionRow {
  id: string;
  origin: SessionOrigin;
  level: Level;
  feedback: FeedbackMode;
  topic_id: string | null;
  region_ids: string[];
  question_count: number;
  started_at: string;
  finished_at: string | null;
}

export interface AnswerRow {
  session_id: string;
  position: number;
  item_id: string;
  image_id: string;
  level: Level;
  options: string[];
  answered_item_id: string | null;
  answered_text: string | null;
  correct: boolean;
  ms: number;
  answered_at: string;
}

/** Los mismos límites que la base de datos (si no, la subida fallaría siempre). */
export const MAX_ANSWER_MS = 3_600_000;
export const MAX_ANSWER_TEXT = 200;

export interface SessionToSave {
  /** uuid creado en el móvil al empezar la sesión. */
  id: string;
  origin: SessionOrigin;
  level: Level;
  feedback: FeedbackMode;
  topicId?: string;
  regionIds: string[];
  questions: Question[];
  /** Por índice de pregunta; puede tener huecos (preguntas sin responder). */
  results: (QuestionResult | undefined)[];
  startedAt: Date;
  finishedAt?: Date;
}

export function sessionToRows(session: SessionToSave): {
  session: PracticeSessionRow;
  answers: AnswerRow[];
} {
  const answeredAt = (session.finishedAt ?? session.startedAt).toISOString();
  const answers: AnswerRow[] = [];
  session.results.forEach((result, position) => {
    if (!result) return;
    const { question } = result;
    answers.push({
      session_id: session.id,
      position,
      item_id: question.itemId,
      image_id: question.imageId,
      level: question.level,
      options: question.kind === 'choice' ? question.options : [],
      answered_item_id: result.answeredItemId ?? null,
      answered_text: result.answeredText?.slice(0, MAX_ANSWER_TEXT) ?? null,
      correct: result.correct,
      ms: Math.min(MAX_ANSWER_MS, Math.max(0, Math.round(result.ms))),
      answered_at: answeredAt,
    });
  });

  return {
    session: {
      id: session.id,
      origin: session.origin,
      level: session.level,
      feedback: session.feedback,
      topic_id: session.topicId ?? null,
      region_ids: session.regionIds,
      question_count: session.questions.length,
      started_at: session.startedAt.toISOString(),
      finished_at: session.finishedAt?.toISOString() ?? null,
    },
    answers,
  };
}

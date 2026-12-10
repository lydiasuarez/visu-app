/**
 * Reportar un problema de una especie (foto o nombre). Lo que el usuario
 * elige y escribe, validado y listo para guardar en la tabla `reports`
 * (supabase/migrations/…_incidencias.sql). Sin React ni red.
 */

export type ReportType = 'wrong_photo' | 'wrong_name' | 'other';

/** Motivos, en el orden en que se ofrecen (los mismos tipos que la base de datos). */
export const REPORT_REASONS: readonly { type: ReportType; label: string }[] = [
  { type: 'wrong_photo', label: 'La foto no corresponde' },
  { type: 'wrong_name', label: 'El nombre está mal escrito' },
  { type: 'other', label: 'Otro problema' },
];

/** Máximo de caracteres del comentario (igual que en la base de datos). */
export const REPORT_MAX = 1000;

export interface ReportDraft {
  itemId: string;
  imageId: string | null;
  type: ReportType;
  message: string;
}

/** Fila que se envía (el usuario, el estado y la fecha los pone la base de datos). */
export interface ReportRow {
  item_id: string;
  image_id: string | null;
  type: ReportType;
  message: string;
}

/** Qué falta para poder enviar (null: se puede). En «Otro» hay que contar qué pasa. */
export function reportProblem(draft: Pick<ReportDraft, 'type' | 'message'>): string | null {
  const message = draft.message.trim();
  if (draft.type === 'other' && message === '') return 'Cuéntanos qué problema has visto.';
  if (message.length > REPORT_MAX)
    return `El comentario no puede pasar de ${REPORT_MAX} caracteres.`;
  return null;
}

export function reportRow(draft: ReportDraft): ReportRow {
  return {
    item_id: draft.itemId,
    image_id: draft.imageId,
    type: draft.type,
    message: draft.message.trim(),
  };
}

export type ReportResult = 'ok' | 'limit' | 'offline' | 'error';

/** Resultado de la base de datos → qué decir (54000: cupo de 20 al día). */
export function reportResult(errorCode: string | null | undefined): ReportResult {
  if (errorCode === null || errorCode === undefined) return 'ok';
  if (errorCode === '54000') return 'limit';
  if (errorCode === '' || errorCode === 'offline') return 'offline';
  return 'error';
}

export const REPORT_MESSAGES: Record<Exclude<ReportResult, 'ok'>, string> = {
  limit: 'Hoy ya has enviado muchos avisos. Mañana podrás enviar más.',
  offline: 'No hay conexión. Inténtalo de nuevo cuando tengas internet.',
  error: 'No se ha podido enviar. Inténtalo de nuevo en un momento.',
};

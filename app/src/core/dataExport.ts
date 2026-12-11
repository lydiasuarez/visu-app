/**
 * «Descargar mis datos» (RGPD: acceso y portabilidad). La base de datos
 * devuelve lo suyo (export_my_data, ver docs/09-base-de-datos.md); aquí se le
 * añade el email (lo guarda Auth, no las tablas) y se prepara el archivo.
 */

export interface DataExportFile {
  fileName: string;
  /** JSON legible (con sangría), para guardarlo o compartirlo tal cual. */
  text: string;
}

/** Versión del formato del archivo (súbela si cambia su forma). */
export const DATA_EXPORT_FORMAT = 1;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** `visu-mis-datos-2026-12-11.json` (fecha local del móvil). */
export function dataExportFileName(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `visu-mis-datos-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

/**
 * Archivo final, o null si lo recibido no es una descarga válida de esta
 * cuenta (sin cuenta, otra cuenta o respuesta rota: mejor no dar nada).
 */
export function buildDataExport(
  raw: unknown,
  account: { id: string; email: string | null },
  now: Date = new Date(),
): DataExportFile | null {
  if (!isRecord(raw) || raw.userId !== account.id) return null;
  const content = {
    app: 'VISU',
    format: DATA_EXPORT_FORMAT,
    email: account.email,
    ...raw,
  };
  return { fileName: dataExportFileName(now), text: JSON.stringify(content, null, 2) };
}

/** Textos de «Descargar mis datos». */
export const DATA_EXPORT_OFFLINE =
  'Hace falta conexión a internet para preparar tus datos. Inténtalo de nuevo con conexión.';
export const DATA_EXPORT_UNAVAILABLE =
  'No se ha podido guardar ni compartir el archivo en este dispositivo. Inténtalo otra vez o prueba desde la web de VISU.';

/**
 * Aviso tras preparar el archivo si quedaron sesiones en el móvil sin subir
 * (no van dentro). null si va todo.
 */
export function dataExportNotice(unsent: number): string | null {
  if (unsent <= 0) return null;
  return unsent === 1
    ? 'Falta 1 sesión que aún no se ha guardado en la nube: no va en el archivo. Vuelve a descargarlo cuando tengas conexión.'
    : `Faltan ${unsent} sesiones que aún no se han guardado en la nube: no van en el archivo. Vuelve a descargarlo cuando tengas conexión.`;
}

/**
 * Cuenta de usuario: acceso con código por email, cerrar sesión y borrar la
 * cuenta. Lo usarán las pantallas de acceso y de perfil (ver
 * docs/09-base-de-datos.md, «Pantallas pendientes»).
 */
import { buildDataExport, type DataExportFile } from '@/core/dataExport';

import { flushOutbox, pendingSessions } from './cloud';
import {
  deleteAccountRemote,
  fetchMyData,
  sendEmailCode,
  signOutRemote,
  verifyEmailCode,
  type AuthResult,
} from './remote';
import { clearUserState, getEmail, getUserId } from './store';

export type { AuthResult, DataExportFile };
export { useAccount } from './store';

/** Tiempo máximo para subir lo pendiente al cerrar sesión. */
const SIGN_OUT_FLUSH_MS = 8000;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/**
 * Paso 1 del acceso: envía un código al email (crea la cuenta si no existe).
 * `captchaToken`: solo con la protección contra bots activada (docs/09).
 */
export function requestEmailCode(email: string, captchaToken?: string): Promise<AuthResult> {
  return sendEmailCode(normalizeEmail(email), captchaToken);
}

/** Paso 2 del acceso: comprueba el código. Al acertar, la sesión queda iniciada. */
export function confirmEmailCode(email: string, code: string): Promise<AuthResult> {
  return verifyEmailCode(normalizeEmail(email), code.trim());
}

/**
 * Intenta subir lo pendiente y devuelve cuántas sesiones quedan sin subir
 * (para avisar antes de cerrar sesión: si se cierra, se pierden).
 */
export async function uploadPending(): Promise<number> {
  const userId = getUserId();
  if (!userId) return 0;
  const timeout = new Promise<number>((resolve) => setTimeout(resolve, SIGN_OUT_FLUSH_MS, -1));
  const left = await Promise.race([flushOutbox(userId).catch(() => -1), timeout]);
  return left >= 0 ? left : pendingSessions(userId);
}

/**
 * Cierra la sesión y borra lo del usuario del móvil (también lo que no se
 * haya podido subir: antes, la pantalla debe avisar con uploadPending()).
 * Primero se limpia el móvil: sin red, avisar a Supabase puede tardar.
 */
export async function signOut(): Promise<void> {
  await clearUserState();
  signOutRemote().catch(() => {});
}

/**
 * Borra la cuenta y todos sus datos, en la nube y en el móvil. Necesita
 * conexión: devuelve false si no se pudo (y entonces no se ha borrado nada).
 */
export async function deleteAccount(): Promise<boolean> {
  if (!(await deleteAccountRemote())) return false;
  await clearUserState();
  signOutRemote().catch(() => {});
  return true;
}

export interface MyDataExport {
  file: DataExportFile;
  /** Sesiones que siguen en el móvil sin subir: no van en el archivo (avisar). */
  unsent: number;
}

/**
 * «Descargar mis datos» (RGPD): primero intenta subir lo pendiente, para que
 * vaya todo, y luego pide a la nube lo de esta cuenta. Devuelve el archivo
 * (nombre y texto JSON) para guardarlo o compartirlo, o null si no se pudo
 * (sin conexión). Puede tardar hasta unos 40 s: la pantalla debe mostrar que
 * está trabajando.
 */
export async function exportMyData(): Promise<MyDataExport | null> {
  const userId = getUserId();
  if (!userId) return null;
  const unsent = await uploadPending();
  const raw = await fetchMyData().catch(() => null);
  const file = buildDataExport(raw, { id: userId, email: getEmail() });
  return file ? { file, unsent } : null;
}

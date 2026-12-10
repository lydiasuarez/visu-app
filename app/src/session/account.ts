/**
 * Cuenta de usuario: acceso con código por email, cerrar sesión y borrar la
 * cuenta. Lo usarán las pantallas de acceso y de perfil (ver
 * docs/09-base-de-datos.md, «Pantallas pendientes»).
 */
import { flushOutbox, pendingSessions } from './cloud';
import {
  deleteAccountRemote,
  sendEmailCode,
  signOutRemote,
  verifyEmailCode,
  type AuthResult,
} from './remote';
import { clearUserState, getUserId } from './store';

export type { AuthResult };
export { useAccount } from './store';

/** Tiempo máximo para subir lo pendiente al cerrar sesión. */
const SIGN_OUT_FLUSH_MS = 8000;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

/** Paso 1 del acceso: envía un código al email (crea la cuenta si no existe). */
export function requestEmailCode(email: string): Promise<AuthResult> {
  return sendEmailCode(normalizeEmail(email));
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

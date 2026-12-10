/**
 * Acceso con código por email: validación de lo que escribe el usuario y
 * mensajes en español. Sin React ni red (lo usan las pantallas de acceso y
 * perfil a través de session/account.ts).
 */

/** Cifras del código que envía Supabase por email. */
export const CODE_LENGTH = 6;

/** Email con forma válida (la comprobación de verdad la hace el servidor). */
export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

/** Deja solo las cifras (al pegar «123 456» o «123-456») y como mucho CODE_LENGTH. */
export function cleanCode(text: string): string {
  return text.replace(/\D/g, '').slice(0, CODE_LENGTH);
}

export const isCompleteCode = (code: string) => cleanCode(code).length === CODE_LENGTH;

/** Minutos que sirve un código (Supabase: mailer_otp_exp = 600 s, ver docs/09). */
export const CODE_MINUTES = 10;

/** Supabase deja pedir un código por minuto para el mismo email. */
export const RESEND_SECONDS = 60;

/**
 * Segundos que hay que esperar para pedir otro código, si el error es ese
 * («For security purposes, you can only request this after 42 seconds»).
 */
export function retryAfterSeconds(error: { message: string }): number | null {
  const match = /only request this after (\d+) seconds?/i.exec(error.message);
  return match ? Number(match[1]) : null;
}

/** Texto del botón de reenviar: con cuenta atrás mientras no se puede. */
export function resendLabel(secondsLeft: number): string {
  return secondsLeft > 0 ? `Reenviar el código en ${secondsLeft} s` : 'Reenviar el código';
}

/** Error del acceso: el código de Supabase (o 'offline') y su texto original. */
export interface AuthError {
  code?: string;
  message: string;
}

const MESSAGES: Record<string, string> = {
  offline: 'No hay conexión. Comprueba tu internet e inténtalo de nuevo.',
  otp_expired: 'El código no es correcto o ha caducado. Revísalo o pide otro.',
  over_email_send_rate_limit:
    'Ya te hemos enviado varios códigos. Espera un poco antes de pedir otro.',
  over_request_rate_limit: 'Demasiados intentos seguidos. Espera un minuto y vuelve a probar.',
  email_address_invalid: 'Ese email no parece válido. Revisa que esté bien escrito.',
  validation_failed: 'Ese email no parece válido. Revisa que esté bien escrito.',
  email_address_not_authorized: 'Todavía no podemos enviar códigos a ese email.',
  signup_disabled: 'Ahora mismo no se pueden crear cuentas nuevas.',
  otp_disabled: 'Ahora mismo no se puede entrar con código.',
};

const GENERIC = 'No se ha podido completar. Inténtalo de nuevo en un momento.';

/** Mensaje en español para un error del acceso (nunca el texto técnico en inglés). */
export function authErrorMessage(error: AuthError): string {
  // Antes que el código: Supabase manda este caso también como límite de envíos.
  const wait = retryAfterSeconds(error);
  if (wait !== null) {
    return `Espera ${wait} ${wait === 1 ? 'segundo' : 'segundos'} para pedir otro código. El último que te llegó sigue sirviendo.`;
  }
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  // Algunas versiones de Supabase no mandan código: se reconoce por el texto.
  if (/expired|invalid.*token|token.*invalid/i.test(error.message)) return MESSAGES.otp_expired;
  if (/rate limit/i.test(error.message)) {
    return MESSAGES.over_email_send_rate_limit;
  }
  if (/failed to fetch|network/i.test(error.message)) return MESSAGES.offline;
  return GENERIC;
}

/** Aviso antes de cerrar sesión si quedan sesiones sin subir (null: no hace falta avisar). */
export function signOutWarning(pending: number): string | null {
  if (pending <= 0) return null;
  return pending === 1
    ? 'Tienes 1 sesión sin guardar en la nube. Si cierras la sesión se perderá.'
    : `Tienes ${pending} sesiones sin guardar en la nube. Si cierras la sesión se perderán.`;
}

export const DELETE_ACCOUNT_WARNING =
  'Se borrarán tu cuenta y todo tu historial. No se puede deshacer.';

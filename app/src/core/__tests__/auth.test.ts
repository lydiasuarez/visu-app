import { describe, expect, it } from 'vitest';

import {
  authErrorMessage,
  cleanCode,
  isCompleteCode,
  isValidEmail,
  resendLabel,
  retryAfterSeconds,
  signOutWarning,
} from '../auth';

describe('isValidEmail', () => {
  it('acepta emails normales, también con espacios alrededor', () => {
    expect(isValidEmail('ana@correo.es')).toBe(true);
    expect(isValidEmail('  ana.lopez+visu@sub.dominio.com ')).toBe(true);
  });
  it('rechaza lo que no puede ser un email', () => {
    for (const bad of [
      '',
      'ana',
      'ana@',
      '@correo.es',
      'ana@correo',
      'ana @correo.es',
      'ana@correo.e',
    ]) {
      expect(isValidEmail(bad), bad).toBe(false);
    }
  });
});

describe('código', () => {
  it('se queda solo con las cifras y como mucho 6', () => {
    expect(cleanCode('123 456')).toBe('123456');
    expect(cleanCode('12-34-56-78')).toBe('123456');
    expect(cleanCode('ab1')).toBe('1');
  });
  it('está completo con 6 cifras', () => {
    expect(isCompleteCode('12345')).toBe(false);
    expect(isCompleteCode('123 456')).toBe(true);
  });
});

describe('authErrorMessage', () => {
  it('traduce los códigos de Supabase', () => {
    expect(
      authErrorMessage({ code: 'otp_expired', message: 'Token has expired or is invalid' }),
    ).toMatch(/código no es correcto o ha caducado/);
    expect(authErrorMessage({ code: 'over_email_send_rate_limit', message: 'x' })).toMatch(
      /Espera/,
    );
    expect(authErrorMessage({ code: 'offline', message: 'Sin conexión' })).toMatch(
      /No hay conexión/,
    );
  });
  it('sin código, reconoce el texto en inglés', () => {
    expect(authErrorMessage({ message: 'Token has expired or is invalid' })).toMatch(/caducado/);
    expect(
      authErrorMessage({
        message: 'For security purposes, you can only request this after 42 seconds.',
      }),
    ).toMatch(/Espera/);
    expect(authErrorMessage({ message: 'Failed to fetch' })).toMatch(/conexión/);
  });
  it('nunca enseña el texto técnico', () => {
    const msg = authErrorMessage({
      code: 'unexpected_failure',
      message: 'Database error saving new user',
    });
    expect(msg).not.toMatch(/Database/);
    expect(msg).toMatch(/Inténtalo de nuevo/);
  });
});

describe('signOutWarning', () => {
  it('solo avisa si queda algo sin subir, con singular y plural', () => {
    expect(signOutWarning(0)).toBeNull();
    expect(signOutWarning(1)).toBe(
      'Tienes 1 sesión sin guardar en la nube. Si cierras la sesión se perderá.',
    );
    expect(signOutWarning(3)).toMatch(/se perderán\.$/);
    expect(signOutWarning(3)).toMatch(/^Tienes 3 sesiones sin guardar/);
  });
});

describe('esperar para pedir otro código (un código por minuto y email)', () => {
  const tooSoon = {
    code: 'over_email_send_rate_limit',
    message: 'For security purposes, you can only request this after 42 seconds.',
  };
  it('saca los segundos del mensaje de Supabase', () => {
    expect(retryAfterSeconds(tooSoon)).toBe(42);
    expect(retryAfterSeconds({ message: 'Email rate limit exceeded' })).toBeNull();
  });
  it('dice cuánto esperar y que el último código sigue valiendo, no «varios códigos»', () => {
    const msg = authErrorMessage(tooSoon);
    expect(msg).toBe(
      'Espera 42 segundos para pedir otro código. El último que te llegó sigue sirviendo.',
    );
    expect(authErrorMessage({ message: 'you can only request this after 1 second' })).toMatch(
      /^Espera 1 segundo para/,
    );
  });
  it('el límite de todo el proyecto mantiene su texto', () => {
    expect(
      authErrorMessage({
        code: 'over_email_send_rate_limit',
        message: 'Email rate limit exceeded',
      }),
    ).toMatch(/varios códigos/);
  });
  it('el botón de reenviar cuenta atrás', () => {
    expect(resendLabel(42)).toBe('Reenviar el código en 42 s');
    expect(resendLabel(0)).toBe('Reenviar el código');
  });
});

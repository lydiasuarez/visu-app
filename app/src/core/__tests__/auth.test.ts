import { describe, expect, it } from 'vitest';

import { authErrorMessage, cleanCode, isCompleteCode, isValidEmail, signOutWarning } from '../auth';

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

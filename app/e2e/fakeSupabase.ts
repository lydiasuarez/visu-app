import type { Page, Route } from '@playwright/test';

/** Dirección falsa que usa el servidor de pruebas «cuenta» (ver playwright.config.ts). */
export const FAKE_SUPABASE_URL = 'http://supabase.visu.test';

export interface FakeOptions {
  /** Comunidades guardadas en la cuenta (vacío = cuenta nueva). */
  accountRegions?: string[];
  /** Código que acepta el servidor. */
  code?: string;
  /** Sin conexión al borrar la cuenta. */
  deleteFails?: boolean;
  /** Ya se han enviado los 20 avisos del día. */
  reportLimit?: boolean;
  /** Pedir código responde «espera N segundos» (ya se pidió hace poco). */
  otpWaitSeconds?: number;
  /** Sin conexión al subir sesiones (quedan pendientes en el móvil). */
  uploadFails?: boolean;
  /** Sin conexión al pedir «Descargar mis datos». */
  exportFails?: boolean;
}

/**
 * Supabase simulado: responde a lo que pide la app (acceso por código,
 * comunidades, subir sesiones, cerrar sesión y borrar la cuenta) y apunta
 * cada petición para poder comprobarla.
 */
export async function fakeSupabase(page: Page, options: FakeOptions = {}) {
  const {
    accountRegions = [],
    code = '123456',
    deleteFails = false,
    uploadFails = false,
    otpWaitSeconds,
    reportLimit = false,
    exportFails = false,
  } = options;
  const calls: { method: string; path: string; body: unknown }[] = [];
  const user = {
    id: '00000000-0000-4000-8000-000000000001',
    aud: 'authenticated',
    role: 'authenticated',
    email: 'ana@correo.es',
    app_metadata: { provider: 'email' },
    user_metadata: {},
    created_at: '2026-12-10T00:00:00Z',
  };
  const json = (route: Route, status: number, body: unknown) =>
    route.fulfill({
      status,
      contentType: 'application/json',
      headers: {
        'access-control-allow-origin': '*',
        'access-control-allow-headers': '*',
      },
      body: JSON.stringify(body),
    });

  await page.route(`${FAKE_SUPABASE_URL}/**`, async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === 'OPTIONS') return json(route, 200, {});
    const body = request.postDataJSON?.() ?? null;
    calls.push({ method: request.method(), path, body });

    if (path === '/auth/v1/otp') {
      if (otpWaitSeconds === undefined) return json(route, 200, {});
      return json(route, 429, {
        code: 429,
        error_code: 'over_email_send_rate_limit',
        msg: `For security purposes, you can only request this after ${otpWaitSeconds} seconds.`,
      });
    }
    if (path === '/auth/v1/verify') {
      if ((body as { token?: string })?.token !== code) {
        return json(route, 403, {
          code: 'otp_expired',
          error_code: 'otp_expired',
          msg: 'Token has expired or is invalid',
        });
      }
      const now = Math.floor(Date.now() / 1000);
      return json(route, 200, {
        access_token: 'token-de-prueba',
        token_type: 'bearer',
        expires_in: 3600,
        expires_at: now + 3600,
        refresh_token: 'refresco-de-prueba',
        user,
      });
    }
    if (path === '/auth/v1/user') return json(route, 200, user);
    if (path === '/auth/v1/logout') return route.fulfill({ status: 204 });
    if (path === '/rest/v1/user_regions') {
      return json(
        route,
        200,
        accountRegions.map((region_id) => ({ region_id })),
      );
    }
    if (path === '/rest/v1/reports') {
      if (reportLimit) {
        return json(route, 400, {
          code: '54000',
          message: 'Cupo diario superado (20 al día)',
        });
      }
      return route.fulfill({
        status: 201,
        headers: { 'access-control-allow-origin': '*' },
      });
    }
    if (path === '/rest/v1/rpc/export_my_data') {
      if (exportFails) return route.abort('internetdisconnected');
      return json(route, 200, { userId: user.id, regions: accountRegions, sessions: [] });
    }
    if (path === '/rest/v1/rpc/delete_my_account') {
      return deleteFails ? route.abort('internetdisconnected') : json(route, 200, null);
    }
    const upload =
      path.startsWith('/rest/v1/practice_sessions') || path.startsWith('/rest/v1/answers');
    if (upload && uploadFails) return route.abort('internetdisconnected');
    if (
      path.startsWith('/rest/v1/rpc/') ||
      path.startsWith('/rest/v1/practice_sessions') ||
      path.startsWith('/rest/v1/answers')
    ) {
      return route.fulfill({
        status: 201,
        headers: { 'access-control-allow-origin': '*' },
      });
    }
    // Catálogo y lo demás: como si no hubiera nada nuevo.
    return json(route, 404, {
      code: 'PGRST205',
      message: 'no existe en la prueba',
    });
  });

  return { calls, user };
}

import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { defineConfig, devices } from '@playwright/test';

import { FAKE_SUPABASE_URL } from './e2e/fakeSupabase';

/**
 * Pruebas de extremo a extremo sobre la versión web de la app (Expo web).
 * Se ejecutan con tamaño de móvil, porque la app es principalmente móvil.
 *
 *   npm run test:e2e
 */
// Puerto propio (no el 8081 de la vista previa en vivo): las pruebas usan un
// servidor sin recarga en caliente, que es estable, y no interfieren con ella.
// E2E_PORT permite usar otro si dos copias del proyecto se prueban a la vez.
const PORT = Number(process.env.E2E_PORT ?? 8082);
// Segundo servidor, con un Supabase falso (lo simula e2e/fakeSupabase.ts):
// prueba el acceso y la cuenta sin tocar nunca la base de datos real.
// Puerto propio y nunca reutilizado: si se reutilizara un servidor ajeno
// (configurado con el Supabase real), las pruebas hablarían con la base de datos de verdad.
const ACCOUNT_PORT = PORT + 11;
const ACCOUNT_SPECS = /(cuenta|reportar|demo|datos)\.spec\.ts/;

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  // El servidor de desarrollo de Expo falla si compila varias páginas a la vez.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    // Red de seguridad: el navegador de las pruebas no puede llegar nunca al
    // Supabase real, aunque por error se use un servidor con app/.env.
    launchOptions: { args: ['--host-resolver-rules=MAP *.supabase.co ~NOTFOUND'] },
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'movil', use: { ...devices['Pixel 7'] }, testIgnore: ACCOUNT_SPECS },
    {
      name: 'cuenta',
      use: { ...devices['Pixel 7'], baseURL: `http://localhost:${ACCOUNT_PORT}` },
      testMatch: ACCOUNT_SPECS,
    },
  ],
  webServer: [
    {
      command: `npx expo start --web --port ${PORT}`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      // Modo no interactivo (sin menú de teclado ni recarga en caliente).
      // Sin Supabase: las pruebas nunca tocan la base de datos real (vacías,
      // Expo no las rellena con app/.env).
      // EXPO_NO_DOTENV: Expo no lee app/.env (si no, rellena las vacías con el Supabase real).
      env: {
        CI: '1',
        EXPO_NO_DOTENV: '1',
        VISU_E2E: join(tmpdir(), `visu-metro-e2e-${PORT}`),
        EXPO_PUBLIC_SUPABASE_URL: '',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '',
      },
      stdout: 'ignore',
      timeout: 180_000,
    },
    {
      command: `npx expo start --web --port ${ACCOUNT_PORT}`,
      url: `http://localhost:${ACCOUNT_PORT}`,
      reuseExistingServer: false,
      env: {
        CI: '1',
        EXPO_NO_DOTENV: '1',
        VISU_E2E: join(tmpdir(), `visu-metro-e2e-${ACCOUNT_PORT}`),
        EXPO_PUBLIC_SUPABASE_URL: FAKE_SUPABASE_URL,
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'clave-de-prueba',
      },
      stdout: 'ignore',
      timeout: 180_000,
    },
  ],
});

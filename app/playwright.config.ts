import { defineConfig, devices } from '@playwright/test';

/**
 * Pruebas de extremo a extremo sobre la versión web de la app (Expo web).
 * Se ejecutan con tamaño de móvil, porque la app es principalmente móvil.
 *
 *   npm run test:e2e
 */
// Puerto propio (no el 8081 de la vista previa en vivo): las pruebas usan un
// servidor sin recarga en caliente, que es estable, y no interfieren con ella.
const PORT = 8082;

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
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'movil', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: `npx expo start --web --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    // Modo no interactivo (sin menú de teclado ni recarga en caliente).
    env: { CI: '1' },
    stdout: 'ignore',
    timeout: 180_000,
  },
});

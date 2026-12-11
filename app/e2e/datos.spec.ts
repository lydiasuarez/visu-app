import { readFile } from 'node:fs/promises';

import { expect, test, type Page } from '@playwright/test';

import { openProfile, signIn } from './conCuenta';

/** «Descargar mis datos» (RGPD) en el perfil, con el Supabase simulado. En la web se descarga. */

const downloadRow = (page: Page) => page.getByRole('button', { name: /^Descargar mis datos/ });

test('descarga un archivo con los datos de la cuenta y el email', async ({ page }) => {
  await signIn(page, { accountRegions: ['andalucia'] });
  await openProfile(page);
  const download = page.waitForEvent('download');
  await downloadRow(page).click();

  const file = await download;
  expect(file.suggestedFilename()).toMatch(/^visu-mis-datos-\d{4}-\d{2}-\d{2}\.json$/);
  const data = JSON.parse(await readFile((await file.path())!, 'utf8'));
  expect(data).toMatchObject({ app: 'VISU', email: 'ana@correo.es', regions: ['andalucia'] });
  // Al terminar, la fila vuelve a estar disponible.
  await expect(downloadRow(page)).toBeEnabled();
});

test('sin conexión avisa y no descarga nada', async ({ page }) => {
  await signIn(page, { accountRegions: ['andalucia'], exportFails: true });
  await openProfile(page);
  let downloaded = false;
  page.on('download', () => (downloaded = true));
  // Se cierra al salir (esperarlo después del clic podría bloquear el clic).
  let message = '';
  page.once('dialog', (d) => {
    message = d.message();
    void d.accept();
  });
  await downloadRow(page).click();
  await expect.poll(() => message).toContain('Hace falta conexión');
  expect(downloaded).toBe(false);
});

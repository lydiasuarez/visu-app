import { expect, test, type Page } from '@playwright/test';

import { fakeSupabase } from './fakeSupabase';

/** Demo antes de registrarse (proyecto «cuenta»: con base de datos, la cuenta es obligatoria). */

async function startDemo(page: Page) {
  const fake = await fakeSupabase(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Probar sin cuenta' }).click();
  await expect(page.getByRole('progressbar', { name: 'Pregunta 1 de 5' })).toBeVisible();
  return fake;
}

/** Responde todas las preguntas con la primera opción. */
async function answerAll(page: Page) {
  for (let n = 1; n <= 5; n++) {
    await expect(page.getByRole('progressbar', { name: `Pregunta ${n} de 5` })).toBeVisible();
    await page.getByRole('radio').first().click();
    await page.getByRole('button', { name: n === 5 ? 'Ver resultados' : 'Siguiente' }).click();
  }
}

test('sin cuenta: 5 preguntas, el resumen invita a crear la cuenta y no se guarda nada', async ({
  page,
}) => {
  const fake = await startDemo(page);
  // En la demo no se puede avisar de errores: hace falta cuenta.
  await expect(page.getByRole('button', { name: 'Reportar un problema' })).toHaveCount(0);
  await answerAll(page);

  await expect(page.getByRole('heading', { name: 'Así se entrena en VISU' })).toBeVisible();
  await expect(page.getByText(/Crea tu cuenta gratis/)).toBeVisible();
  // Sin «Repetir fallos», sin puntos: lo único importante es crear la cuenta.
  await expect(page.getByRole('button', { name: 'Repetir fallos' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
  await expect(page.getByLabel('Tu email')).toBeVisible();
  // La demo se ha descartado: su resumen ya no se abre ni con un enlace directo.
  await page.goto('/results');
  await expect(page.getByLabel('Tu email')).toBeVisible();

  const writes = fake.calls.filter((c) => c.method !== 'GET' && c.path.startsWith('/rest/v1/'));
  expect(writes).toEqual([]);
});

test('salir de la demo vuelve al acceso, y el resto de la app sigue cerrado', async ({ page }) => {
  await startDemo(page);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Salir', exact: true }).click();
  await expect(page.getByLabel('Tu email')).toBeVisible();

  // Un enlace directo a otra pantalla sigue llevando al acceso.
  await page.goto('/recursos');
  await expect(page.getByLabel('Tu email')).toBeVisible();
});

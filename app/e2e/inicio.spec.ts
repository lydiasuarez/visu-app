import { expect, test } from '@playwright/test';

import { chooseAndalucia } from './helpers';

const startDaily = async (page: import('@playwright/test').Page) => {
  await chooseAndalucia(page);
  await expect(page.getByRole('heading', { name: 'El reto visual de hoy' })).toBeVisible();
  await page.getByRole('button', { name: /^Reto del día/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Pregunta 1 de 1' })).toBeVisible();
};

test('el reto del día es una sola pregunta y su resumen vuelve al inicio', async ({ page }) => {
  await startDaily(page);
  await page.getByRole('radio').first().click();
  const correct = page.getByRole('radio', { name: /, respuesta correcta$/ });
  await expect(correct).toHaveCount(1);
  // La nota depende de si la primera opción era la buena.
  const hit = (await page.getByRole('radio').first().getAttribute('aria-label'))?.endsWith(
    ', respuesta correcta',
  );
  await page.getByRole('button', { name: 'Ver resultados', exact: true }).click();
  await expect(page.getByText(hit ? '1/1' : '0/1', { exact: true })).toBeVisible();

  // Antes llevaba a Practicar, una pestaña que no se había abierto.
  await page.getByRole('button', { name: 'Volver al inicio' }).click();
  await expect(page.getByRole('heading', { name: 'El reto visual de hoy' })).toBeVisible();
});

test('salir del reto del día vuelve al inicio', async ({ page }) => {
  await startDaily(page);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Salir', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'El reto visual de hoy' })).toBeVisible();
});

test('sin comunidad elegida, un enlace directo lleva a la bienvenida', async ({ page }) => {
  await page.goto('/temas');
  await expect(page.getByLabel('Paso 1 de 3')).toBeVisible();
});

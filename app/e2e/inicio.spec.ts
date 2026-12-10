import { expect, test, type Page } from '@playwright/test';

import { chooseAndalucia } from './helpers';

const openDailyChallenge = async (page: Page) => {
  await chooseAndalucia(page);
  await expect(page.getByRole('heading', { name: 'El reto visual de hoy' })).toBeVisible();
  await page.getByRole('button', { name: /^Reto del día/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Pregunta 1 de 1' })).toBeVisible();
};

test('el reto del día es una sola pregunta y su resumen vuelve al inicio', async ({ page }) => {
  await openDailyChallenge(page);
  await page.getByRole('radio').first().click();
  const correct = page.getByRole('radio', { name: /, respuesta correcta$/ });
  await expect(correct).toHaveCount(1);
  // La nota depende de si la primera opción era la buena.
  const hit = (await page.getByRole('radio').first().getAttribute('aria-label'))?.endsWith(
    ', respuesta correcta',
  );
  const species = (await correct.getAttribute('aria-label'))!.split(',')[0];
  await page.getByRole('button', { name: 'Ver resultados', exact: true }).click();

  // Resumen del reto: si se acertó y qué especie era.
  await expect(
    page.getByRole('heading', { name: hit ? '¡Buen ojo!' : 'Hoy se te ha escapado' }),
  ).toBeVisible();
  await expect(page.getByRole('heading', { name: species, exact: true })).toBeVisible();

  // Antes llevaba a Practicar, una pestaña que no se había abierto.
  await page.getByRole('button', { name: 'Volver al inicio' }).click();
  await expect(page.getByRole('heading', { name: 'El reto visual de hoy' })).toBeVisible();
});

test('salir del reto del día vuelve al inicio', async ({ page }) => {
  await openDailyChallenge(page);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Salir', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'El reto visual de hoy' })).toBeVisible();
});

test('sin comunidad elegida, un enlace directo lleva a la bienvenida', async ({ page }) => {
  await page.goto('/temas');
  await expect(page.getByLabel('Paso 1 de 3')).toBeVisible();
});

test('con comunidad ya elegida, la bienvenida no vuelve a salir aunque se abra por enlace', async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.goto('/bienvenida');
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
  await expect(page.getByLabel('Paso 1 de 3')).toHaveCount(0);
});

test('desde el resumen del reto se abre la ficha de la especie', async ({ page }) => {
  await openDailyChallenge(page);
  await page.getByRole('radio').first().click();
  const species = (await page
    .getByRole('radio', { name: /, respuesta correcta$/ })
    .getAttribute('aria-label'))!.split(',')[0];
  await page.getByRole('button', { name: 'Ver resultados', exact: true }).click();
  await page.getByRole('button', { name: 'Descubrir la ficha' }).click();
  await expect(
    page.getByRole('heading', { name: species }).filter({ visible: true }),
  ).toBeVisible();
});

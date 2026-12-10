import { expect, test } from '@playwright/test';

import { chooseAndalucia } from './helpers';

test('el reto del día es una sola pregunta y termina en el resumen', async ({ page }) => {
  await chooseAndalucia(page);
  await expect(page.getByRole('heading', { name: 'El reto visual de hoy' })).toBeVisible();

  await page.getByRole('button', { name: /^Reto del día/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Pregunta 1 de 1' })).toBeVisible();
  await page.getByRole('radio').first().click();
  await expect(page.getByRole('radio', { name: /, respuesta correcta$/ })).toHaveCount(1);
  await page.getByRole('button', { name: 'Ver resultados', exact: true }).click();
  await expect(page.getByText(/^[01]\/1$/)).toBeVisible();
});

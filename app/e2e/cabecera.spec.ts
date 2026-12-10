import { expect, test, type Page } from '@playwright/test';

import { chooseAndalucia } from './helpers';

const TOPICS_HINT = 'Elige un tema o estudia un bloque entero.';

async function openTopics(page: Page) {
  await chooseAndalucia(page);
  await page.getByText('Estudiar', { exact: true }).click();
  await expect(page.getByText(TOPICS_HINT)).toBeVisible();
}

test('las pestañas de abajo llevan a cada sección y Practicar abre los temas', async ({ page }) => {
  await chooseAndalucia(page);
  const tab = (name: string) => page.getByRole('tab', { name });

  await tab('Practicar').click();
  await expect(page.getByText(TOPICS_HINT)).toBeVisible();
  await tab('Recursos').click();
  await expect(page.getByRole('heading', { name: 'Recursos' }).first()).toBeVisible();
  await tab('Perfil').click();
  await expect(page.getByRole('heading', { name: 'Perfil' }).first()).toBeVisible();
  await tab('Inicio').click();
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
});

test('"Cancelar" cierra el nivel y "Salir" abandona el test tras confirmar', async ({ page }) => {
  await openTopics(page);
  await page
    .getByText(/^Todo /)
    .first()
    .click();
  // Los botones redondos de la cabecera solo llevan icono, pero miden 48 px.
  const cancel = page.getByRole('button', { name: 'Cancelar', exact: true });
  const box = await cancel.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(48);
  expect(box?.height).toBeGreaterThanOrEqual(48);
  await cancel.click();
  await expect(page.getByText(TOPICS_HINT)).toBeVisible();

  await page
    .getByText(/^Todo /)
    .first()
    .click();
  await page.getByText('Empezar', { exact: true }).click();
  await expect(page.getByText('¿Qué especie es?')).toBeVisible();

  // Si se rechaza la confirmación, se sigue en la pregunta.
  page.once('dialog', (d) => d.dismiss());
  await page.getByRole('button', { name: 'Salir', exact: true }).click();
  await expect(page.getByText('¿Qué especie es?')).toBeVisible();

  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Salir', exact: true }).click();
  await expect(page.getByText(TOPICS_HINT)).toBeVisible();
});

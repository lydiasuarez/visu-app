import { expect, test, type Page } from '@playwright/test';

const TOPICS_HINT = 'Elige un tema o estudia un bloque entero.';

async function openTopics(page: Page) {
  await page.goto('/');
  await page.getByText('Andalucía', { exact: true }).click();
  await page.getByText('Estudiar', { exact: true }).click();
  await expect(page.getByText(TOPICS_HINT)).toBeVisible();
}

// Los botones de la cabecera solo llevan icono: se localizan por su etiqueta accesible.

test('"Atrás" mide al menos 48 px y vuelve a inicio', async ({ page }) => {
  await openTopics(page);

  const back = page.getByRole('button', { name: 'Atrás', exact: true });
  const box = await back.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(48);
  expect(box?.height).toBeGreaterThanOrEqual(48);

  await back.click();
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
});

test('"Cancelar" cierra el nivel y "Salir" abandona el test tras confirmar', async ({ page }) => {
  await openTopics(page);
  await page.getByText(/^Todo /).first().click();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(page.getByText(TOPICS_HINT)).toBeVisible();

  await page.getByText(/^Todo /).first().click();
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

import { expect, test, type Page } from '@playwright/test';

/** Abre la primera pregunta de una sesión de 10 (tamaño por defecto) del primer bloque. */
async function openQuestion(page: Page) {
  await page.goto('/');
  await page.getByText('Andalucía', { exact: true }).click();
  await page.getByText('Estudiar', { exact: true }).click();
  await page.getByText(/^Todo /).first().click();
  await page.getByText('Empezar', { exact: true }).click();
  await expect(page.getByText('¿Qué especie es?')).toBeVisible();
}

// Igual que DOUBLE_TAP_MS en quiz.tsx: tras comprobar, "Siguiente" ignora los
// toques durante ese tiempo. Una persona tarda más; la prueba debe esperarlo.
const DOUBLE_TAP_MS = 400;

const progress = (page: Page, n: number) =>
  page.getByRole('progressbar', { name: `Pregunta ${n} de 10` });

test('seleccionar no corrige; "Comprobar respuesta" marca la correcta', async ({ page }) => {
  await openQuestion(page);
  await expect(progress(page, 1)).toHaveAttribute('aria-valuenow', '1');

  const check = page.getByRole('button', { name: 'Comprobar respuesta' });
  await expect(check).toBeDisabled();

  const options = page.getByRole('radio');
  await options.nth(0).click();
  // Se puede cambiar de opinión antes de comprobar.
  await options.nth(1).click();
  await expect(options.nth(1)).toBeChecked();
  await expect(options.nth(0)).not.toBeChecked();
  await expect(check).toBeEnabled();
  await expect(page.getByRole('radio', { name: /respuesta correcta/ })).toHaveCount(0);

  await check.click();
  // Siempre hay exactamente una correcta marcada, y ya no se puede cambiar la respuesta.
  await expect(page.getByRole('radio', { name: /, respuesta correcta$/ })).toHaveCount(1);
  for (const option of await options.all()) await expect(option).toBeDisabled();
  await expect(check).toHaveCount(0);
});

test('un doble toque en "Comprobar respuesta" no se salta la corrección', async ({ page }) => {
  await openQuestion(page);
  await page.getByRole('radio').first().click();
  await page.getByRole('button', { name: 'Comprobar respuesta' }).dblclick();

  await expect(page.getByRole('radio', { name: /, respuesta correcta$/ })).toHaveCount(1);
  await expect(progress(page, 1)).toBeVisible();
});

test('sesión completa: "Ver por qué" al fallar y la nota cuenta una respuesta por pregunta', async ({
  page,
}) => {
  await openQuestion(page);
  const wrong = page.getByRole('radio', { name: /, tu respuesta, incorrecta$/ });
  let fails = 0;

  for (let n = 1; n <= 10; n++) {
    await expect(progress(page, n)).toBeVisible();
    const options = page.getByRole('radio');
    // En la primera se cambia de opinión: solo debe contar la respuesta comprobada.
    if (n === 1) await options.nth(1).click();
    await options.first().click();
    await page.getByRole('button', { name: 'Comprobar respuesta' }).click();
    await expect(page.getByRole('radio', { name: /, respuesta correcta$/ })).toHaveCount(1);

    const failed = (await wrong.count()) > 0;
    const why = page.getByRole('button', { name: 'Ver por qué' });
    if (!failed) {
      await expect(why).toHaveCount(0);
    } else if (fails++ === 0) {
      // La primera vez que se falla, se abre la explicación.
      await why.click();
      await expect(page.getByText('Respuesta correcta', { exact: true })).toBeVisible();
      await expect(page.getByText(/^Elegiste /)).toBeVisible();
    }

    await page.waitForTimeout(DOUBLE_TAP_MS);
    const label = n === 10 ? 'Ver resultados' : 'Siguiente pregunta';
    await page.getByRole('button', { name: label }).click();
  }

  await expect(page.getByText(`${10 - fails}/10`, { exact: true })).toBeVisible();
});

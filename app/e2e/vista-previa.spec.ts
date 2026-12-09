import { expect, test } from '@playwright/test';

test.describe('vista previa del diseño (/design)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/design');
    await expect(page.getByText('Vista previa', { exact: true })).toBeVisible();
  });

  test('cambia de paleta', async ({ page }) => {
    await page.getByRole('button', { name: 'Lavender dream', exact: true }).click();
    await expect(page.getByText('PALETA · LAVENDER DREAM')).toBeVisible();
  });

  test('seleccionar + comprobar: no corrige hasta pulsar "Comprobar respuesta"', async ({ page }) => {
    await page.getByText('Seleccionar + comprobar', { exact: true }).click();

    const check = page.getByRole('button', { name: 'Comprobar respuesta' }).last();
    await expect(check).toBeDisabled();

    await page.getByText('Felis silvestris', { exact: true }).last().click();
    await expect(check).toBeEnabled();
    // Seleccionar todavía no corrige: no hay marcas de acierto/fallo.
    await expect(page.getByRole('button', { name: 'Repetir demo' })).toHaveCount(0);

    await check.click();
    await expect(page.getByRole('button', { name: 'Repetir demo' })).toBeVisible();
  });
});

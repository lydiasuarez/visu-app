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

});

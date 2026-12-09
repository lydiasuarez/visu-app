import { expect, type Page } from '@playwright/test';

/** Abre la app, marca Andalucía (la única comunidad disponible) y continúa. */
export async function chooseAndalucia(page: Page) {
  await page.goto('/');
  await page.getByRole('checkbox', { name: 'Andalucía', exact: true }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
}

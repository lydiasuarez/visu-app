import { expect, type Page } from '@playwright/test';

/** Abre la app, pasa la bienvenida, marca Andalucía (la única disponible) y empieza. */
export async function chooseAndalucia(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await page.getByRole('checkbox', { name: 'Andalucía', exact: true }).click();
  await page.getByRole('button', { name: 'Empezar a estudiar' }).click();
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
}

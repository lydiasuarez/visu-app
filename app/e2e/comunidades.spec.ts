import { expect, test } from '@playwright/test';

import { chooseAndalucia } from './helpers';

test('se eligen comunidades con casillas y se pueden cambiar después', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('¿A qué comunidades te presentas?')).toBeVisible();

  const continuar = page.getByRole('button', { name: 'Continuar' });
  const andalucia = page.getByRole('checkbox', { name: 'Andalucía', exact: true });
  await expect(continuar).toBeDisabled();

  // Marcar y desmarcar: sin ninguna marcada no se puede continuar.
  await andalucia.click();
  await expect(andalucia).toBeChecked();
  await expect(continuar).toBeEnabled();
  await andalucia.click();
  await expect(andalucia).not.toBeChecked();
  await expect(continuar).toBeDisabled();

  // Las no disponibles no se pueden marcar.
  await expect(page.getByRole('checkbox', { name: 'Aragón. Próximamente' })).toBeDisabled();

  await andalucia.click();
  await continuar.click();

  // En inicio, la comunidad es una etiqueta (no se pulsa) y cambiarla es un botón aparte.
  await expect(page.getByText('Andalucía', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Andalucía' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cambiar comunidad' }).click();

  // Al cambiar, se vuelve al selector con lo que ya estaba marcado.
  await expect(andalucia).toBeChecked();
  await continuar.click();
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
});

test('cambiar comunidades se puede cancelar sin perder la selección', async ({ page }) => {
  await chooseAndalucia(page);
  await page.getByRole('button', { name: 'Cambiar comunidad' }).click();

  // Aunque se desmarque todo, Cancelar vuelve al inicio con lo de antes.
  await page.getByRole('checkbox', { name: 'Andalucía', exact: true }).click();
  await page.getByRole('button', { name: 'Cancelar' }).click();
  await expect(page.getByText('Andalucía', { exact: true })).toBeVisible();
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
});

test('la comunidad elegida se recuerda al recargar la página', async ({ page }) => {
  await chooseAndalucia(page);
  await page.getByText('Estudiar', { exact: true }).click();
  await expect(page.getByText('Elige un tema o estudia un bloque entero.')).toBeVisible();

  // Antes, recargar aquí devolvía al selector de comunidades.
  await page.reload();
  await expect(page.getByText('Elige un tema o estudia un bloque entero.')).toBeVisible();
});

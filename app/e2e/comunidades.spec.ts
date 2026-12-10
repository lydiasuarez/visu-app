import { expect, test } from '@playwright/test';

import { chooseAndalucia } from './helpers';

test('la bienvenida lleva a elegir comunidades con casillas y se pueden cambiar después', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByLabel('Paso 1 de 3')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByLabel('Paso 2 de 3')).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: '¿Dónde te presentas?' })).toBeVisible();

  const empezar = page.getByRole('button', { name: 'Empezar a estudiar' });
  const andalucia = page.getByRole('checkbox', { name: 'Andalucía', exact: true });
  await expect(empezar).toBeDisabled();

  // Marcar y desmarcar: sin ninguna marcada no se puede empezar.
  await andalucia.click();
  await expect(andalucia).toBeChecked();
  await expect(empezar).toBeEnabled();
  await andalucia.click();
  await expect(andalucia).not.toBeChecked();
  await expect(empezar).toBeDisabled();

  await andalucia.click();
  await empezar.click();

  // En inicio, la comunidad es una etiqueta (no se pulsa) y cambiarla es un botón aparte.
  await expect(page.getByText('Andalucía', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Andalucía' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Cambiar comunidad' }).click();

  // Al cambiar se va directo a elegir, con lo que ya estaba marcado.
  await expect(andalucia).toBeChecked();
  await empezar.click();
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

test('al volver a abrir la app no repite la bienvenida', async ({ page }) => {
  await chooseAndalucia(page);
  await page.reload();
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Continuar' })).toHaveCount(0);
});

test('con datos guardados rotos se empieza de cero, sin pantalla en blanco', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('visu.regionIds', '{roto'));
  await page.goto('/');
  await expect(page.getByLabel('Paso 1 de 3')).toBeVisible();
});

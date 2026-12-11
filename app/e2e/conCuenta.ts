import { expect, type Page } from '@playwright/test';

import { fakeSupabase, type FakeOptions } from './fakeSupabase';

/** Título principal (h1) de la pantalla. */
export const title = (page: Page, name: string) => page.getByRole('heading', { name, level: 1 });

/** Entra con el Supabase simulado (proyecto «cuenta»). Devuelve el simulador. */
export async function signIn(page: Page, options: FakeOptions = {}) {
  const fake = await fakeSupabase(page, options);
  await page.goto('/');
  await expect(title(page, 'Entra en VISU')).toBeVisible();
  await page.getByLabel('Tu email').fill('  Ana@Correo.es ');
  await page.getByRole('button', { name: 'Enviarme un código' }).click();
  await expect(title(page, 'Escribe el código')).toBeVisible();
  // Al completar las 6 cifras entra solo (también si el móvil rellena el código).
  await page.getByLabel('Código de 6 cifras').fill('123 456');
  return fake;
}

/** Abre la pestaña Perfil y espera las filas de la cuenta. */
export async function openProfile(page: Page) {
  await page.getByRole('tab', { name: 'Perfil' }).click();
  await expect(page.getByRole('button', { name: /^Cerrar sesión/ })).toBeVisible();
}

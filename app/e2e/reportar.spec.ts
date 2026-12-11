import { expect, test, type Page } from '@playwright/test';

import { fakeSupabase, type FakeOptions } from './fakeSupabase';

/**
 * «Reportar un problema»: con cuenta (Supabase simulado, proyecto «cuenta»).
 * Sin base de datos no se ofrece (no hay a dónde enviarlo).
 */

async function openQuestion(page: Page, options: FakeOptions = {}) {
  const fake = await fakeSupabase(page, {
    accountRegions: ['andalucia'],
    ...options,
  });
  await page.goto('/');
  await page.getByLabel('Tu email').fill('ana@correo.es');
  await page.getByRole('button', { name: 'Enviarme un código' }).click();
  await page.getByLabel('Código de 6 cifras').fill('123456');
  await page.getByRole('tab', { name: 'Practicar' }).click();
  await page.getByRole('button', { name: /^Reto rápido/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Pregunta 1 de 10' })).toBeVisible();
  return fake;
}

const sheet = (page: Page) => page.getByRole('dialog', { name: 'Reportar un problema' });

test('desde una pregunta: elige el motivo, comenta y llega a los revisores', async ({ page }) => {
  const fake = await openQuestion(page);
  await page.getByRole('button', { name: 'Reportar un problema' }).click();
  await expect(sheet(page)).toBeVisible();
  await expect(page.getByRole('radio', { name: 'La foto no corresponde' })).toBeChecked();

  // «Otro» necesita contar qué pasa.
  await page.getByRole('radio', { name: 'Otro problema' }).click();
  await page.getByRole('button', { name: 'Enviar aviso' }).click();
  await expect(sheet(page).getByRole('alert')).toHaveText('Cuéntanos qué problema has visto.');
  expect(fake.calls.some((c) => c.path === '/rest/v1/reports')).toBe(false);

  await page.getByLabel('Qué has visto').fill('  La foto está muy borrosa  ');
  await page.getByRole('button', { name: 'Enviar aviso' }).click();
  await expect(page.getByRole('heading', { name: '¡Gracias por avisar!' })).toBeVisible();
  const sent = fake.calls.find((c) => c.path === '/rest/v1/reports');
  expect(sent?.body).toMatchObject({
    type: 'other',
    message: 'La foto está muy borrosa',
  });
  expect((sent?.body as { item_id: string }).item_id).toBeTruthy();
  expect((sent?.body as { image_id: string }).image_id).toMatch(/^img-/);

  // Al cerrar, sigue en la misma pregunta.
  await page.getByRole('button', { name: 'Cerrar', exact: true }).last().click();
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.getByRole('progressbar', { name: 'Pregunta 1 de 10' })).toBeVisible();
});

test('se cierra tocando fuera, con Escape o con Cancelar, sin enviar nada', async ({ page }) => {
  const fake = await openQuestion(page);
  await page.getByRole('button', { name: 'Reportar un problema' }).click();
  // Mientras está abierta, la pregunta de debajo no existe para el lector de pantalla.
  await expect(page.getByRole('radiogroup', { name: 'Opciones' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Salir', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(sheet(page)).toHaveCount(0);
  await expect(page.getByRole('radiogroup', { name: 'Opciones' })).toBeVisible();

  await page.getByRole('button', { name: 'Reportar un problema' }).click();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(sheet(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Reportar un problema' }).click();
  await page.mouse.click(200, 60); // el velo, por encima de la hoja
  await expect(sheet(page)).toHaveCount(0);
  expect(fake.calls.some((c) => c.path === '/rest/v1/reports')).toBe(false);
});

test('con el cupo del día agotado, lo explica y deja la hoja abierta', async ({ page }) => {
  await openQuestion(page, { reportLimit: true });
  await page.getByRole('button', { name: 'Reportar un problema' }).click();
  await page.getByRole('button', { name: 'Enviar aviso' }).click();
  await expect(sheet(page).getByRole('alert')).toHaveText(/Mañana podrás enviar más/);
  await expect(sheet(page)).toBeVisible();
});

test('desde la ficha: reporta la foto que se está viendo', async ({ page }) => {
  const fake = await openQuestion(page);
  await page.goto('/recursos/especie/' + 'actinia-equina');
  await expect(page.getByRole('heading', { name: 'Ficha', level: 1 })).toBeVisible();
  await page.getByRole('button', { name: 'Foto siguiente' }).click();
  await page.getByRole('button', { name: 'Reportar un problema' }).click();
  await page.getByRole('button', { name: 'Enviar aviso' }).click();
  await expect(page.getByRole('heading', { name: '¡Gracias por avisar!' })).toBeVisible();
  const sent = fake.calls.find((c) => c.path === '/rest/v1/reports')?.body as {
    item_id: string;
    image_id: string;
    type: string;
  };
  expect(sent.type).toBe('wrong_photo');
  expect(sent.item_id).toMatch(/actinia/);
});

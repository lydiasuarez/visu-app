import { expect, test } from '@playwright/test';

import { chooseAndalucia, openTopics } from './helpers';

test('"Reto rápido" empieza ya un test de 10 preguntas y al salir vuelve a Practicar', async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.getByRole('tab', { name: 'Practicar' }).click();
  await page.getByRole('button', { name: /^Reto rápido/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Pregunta 1 de 10' })).toBeVisible();

  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Salir', exact: true }).click();
  await expect(page.getByRole('heading', { name: '¿Cómo quieres practicar?' })).toBeVisible();
});

test('al terminar un reto rápido, el resumen vuelve a Practicar', async ({ page }) => {
  await chooseAndalucia(page);
  await page.getByRole('tab', { name: 'Practicar' }).click();
  await page.getByRole('button', { name: /^Reto rápido/ }).click();
  for (let n = 1; n <= 10; n++) {
    await expect(page.getByRole('progressbar', { name: `Pregunta ${n} de 10` })).toBeVisible();
    await page.getByRole('radio').first().click();
    await page
      .getByRole('button', { name: n === 10 ? 'Ver resultados' : 'Siguiente', exact: true })
      .click();
  }
  await page.getByRole('button', { name: 'Volver a practicar' }).click();
  await expect(page.getByRole('heading', { name: '¿Cómo quieres practicar?' })).toBeVisible();
});

test('"Práctica personalizada" configura todo el temario y "Cancelar" vuelve a Practicar', async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.getByRole('tab', { name: 'Practicar' }).click();
  await page.getByRole('button', { name: /^Práctica personalizada/ }).click();
  await expect(page.getByRole('heading', { name: 'Prepara tu sesión' })).toBeVisible();
  await expect(page.getByText(/^Todo el temario · \d+ especies$/)).toBeVisible();
  await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
  await expect(page.getByRole('heading', { name: '¿Cómo quieres practicar?' })).toBeVisible();
});

test('"Todo" de un grupo configura la práctica de ese grupo', async ({ page }) => {
  await openTopics(page);
  await page.getByRole('button', { name: /^Practicar todo Animales I:/ }).click();
  await expect(page.getByRole('heading', { name: 'Prepara tu sesión' })).toBeVisible();
  await expect(page.getByText(/^Animales I: .+ · \d+ especies?$/)).toBeVisible();
});

test('si se piden más preguntas de las que hay, avisa y usa todas las especies', async ({
  page,
}) => {
  await openTopics(page);
  const row = page.getByRole('button', { name: /^Poríferos\. \d+ especies?$/ });
  const available = Number((await row.getAttribute('aria-label'))?.match(/(\d+) especies?$/)?.[1]);
  expect(available).toBeLessThan(30);
  await row.click();

  await page.getByRole('radio', { name: '30 preguntas' }).click();
  await expect(
    page.getByText(new RegExp(`^Este tema tiene ${available} especies?: se usarán`)),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Empezar práctica' }).click();
  await expect(page.getByRole('progressbar', { name: `Pregunta 1 de ${available}` })).toBeVisible();
});

import { expect, test, type Page } from '@playwright/test';

import { chooseAndalucia } from './helpers';

const openDailyChallenge = async (page: Page) => {
  await chooseAndalucia(page);
  await expect(page.getByRole('heading', { name: 'El reto visual de hoy' })).toBeVisible();
  await page.getByRole('button', { name: /^Reto del día/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Pregunta 1 de 1' })).toBeVisible();
};

/**
 * El reto es la misma especie todo el día y no se puede repetir: se juega una
 * vez para saber cuál es, se borra lo guardado y se vuelve a empezar.
 */
async function learnDailySpecies(page: Page): Promise<string> {
  await openDailyChallenge(page);
  await page.getByRole('radio').first().click();
  const label = await page
    .getByRole('radio', { name: /, respuesta correcta$/ })
    .getAttribute('aria-label');
  await expect(
    page.getByRole('heading', { name: /^(¡Buen ojo!|Hoy se te ha escapado)$/ }),
  ).toBeVisible();
  await page.evaluate(() => localStorage.removeItem('visu.daily'));
  await page.goto('/');
  await page.getByRole('button', { name: /^Reto del día/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Pregunta 1 de 1' })).toBeVisible();
  return label!.split(',')[0];
}

test('la pregunta del reto tiene dos opciones y la etiqueta del grupo, no la comunidad', async ({
  page,
}) => {
  await openDailyChallenge(page);
  await expect(page.getByRole('radio')).toHaveCount(2);
  await expect(page.getByText('Elige entre las dos: se corrige al momento')).toBeVisible();
  // (El inicio sigue debajo, oculto: solo cuenta lo visible.)
  await expect(page.getByText('Andalucía', { exact: true }).filter({ visible: true })).toHaveCount(
    0,
  );
});

test('acertar el reto: revela la especie y en el inicio queda completado, sin repetirlo', async ({
  page,
}) => {
  const species = await learnDailySpecies(page);
  await page.getByRole('radio', { name: species, exact: true }).click();

  // Sin "Ver resultados": tras ver la corrección, salta solo al resultado.
  await expect(page.getByRole('heading', { name: '¡Buen ojo!' })).toBeVisible();
  await expect(page.getByRole('heading', { name: species, exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Respuestas incorrectas' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Repetir fallos' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Volver al inicio' }).click();
  const done = page.getByRole('button', {
    name: `Reto completado. Especie descubierta: ${species}. La acertaste. Ver resultado`,
  });
  await expect(done).toBeVisible();
  await expect(page.getByRole('button', { name: /^Reto del día/ })).toHaveCount(0);

  // Sigue completado al volver a abrir la app, y lleva directo al resultado.
  await page.reload();
  await done.click();
  await expect(page.getByRole('heading', { name: '¡Buen ojo!' })).toBeVisible();
  await expect(page.getByRole('progressbar')).toHaveCount(0);
  // Ni con un enlace directo se puede volver a contestar.
  await page.goto('/quiz');
  await expect(page.getByText('No hay ninguna sesión en marcha.')).toBeVisible();
});

test('a medianoche, con la app abierta, el reto vuelve a estar por hacer', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 11, 11, 23, 58) });
  await openDailyChallenge(page);
  await page.getByRole('radio').first().click();
  await expect(
    page.getByRole('heading', { name: /^(¡Buen ojo!|Hoy se te ha escapado)$/ }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Volver al inicio' }).click();
  await expect(page.getByRole('button', { name: /^Reto completado/ })).toBeVisible();

  await page.clock.fastForward('03:00');
  await expect(page.getByRole('button', { name: /^Reto del día/ })).toBeVisible();
});

test('fallar el reto: compara las dos especies y deja abrir la ficha', async ({ page }) => {
  const species = await learnDailySpecies(page);
  const labels = await page
    .getByRole('radio')
    .evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')!));
  const wrong = labels.find((l) => l !== species)!;
  await page.getByRole('radio', { name: wrong, exact: true }).click();
  await expect(
    page.getByText('Ahora podrás comparar ambas especies.', { exact: false }),
  ).toBeVisible();

  await expect(page.getByRole('heading', { name: 'Hoy se te ha escapado' })).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Se parecen, pero no son lo mismo' }),
  ).toBeVisible();
  await expect(page.getByLabel(new RegExp(`^La correcta: ${species}`))).toBeVisible();
  await expect(page.getByLabel(new RegExp(`^Tu elección: ${wrong}`))).toBeVisible();
  await expect(page.getByLabel(/^Filo: .+ la correcta, .+ la que elegiste$/)).toBeVisible();
  await expect(page.getByText(/comparten/i)).toBeVisible();
  // La comparación sustituye a la lista de fallos.
  await expect(page.getByRole('heading', { name: 'Respuestas incorrectas' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Descubrir la ficha' }).click();
  await expect(page).toHaveURL(/\/recursos\/especie\//);
  await expect(page.getByRole('heading', { name: 'Hoy se te ha escapado' })).toHaveCount(0);

  // En el inicio queda hecho: vuelve a la comparación, no a la pregunta.
  await page.goto('/');
  await page.getByRole('button', { name: /^Reto completado/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Se parecen, pero no son lo mismo' }),
  ).toBeVisible();
});

test('salir del reto del día vuelve al inicio', async ({ page }) => {
  await openDailyChallenge(page);
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: 'Salir', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'El reto visual de hoy' })).toBeVisible();
});

test('sin comunidad elegida, un enlace directo lleva a la bienvenida', async ({ page }) => {
  await page.goto('/temas');
  await expect(page.getByLabel('Paso 1 de 3')).toBeVisible();
});

test('con comunidad ya elegida, la bienvenida no vuelve a salir aunque se abra por enlace', async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.goto('/bienvenida');
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
  await expect(page.getByLabel('Paso 1 de 3')).toHaveCount(0);
});

test('el inicio no tiene la tarjeta del compañero de estudio', async ({ page }) => {
  await chooseAndalucia(page);
  await expect(page.getByRole('heading', { name: 'El reto visual de hoy' })).toBeVisible();
  await expect(page.getByText(/bajo la lupa|compañero de estudio/i)).toHaveCount(0);
});

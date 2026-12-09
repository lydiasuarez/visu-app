import { expect, test } from '@playwright/test';

test('elegir comunidad, tema y nivel, y responder una pregunta', async ({ page }) => {
  await page.goto('/');

  // Inicio: sin comunidad elegida se muestra el selector.
  await expect(page.getByText('¿A qué comunidad te presentas?')).toBeVisible();
  await page.getByText('Andalucía', { exact: true }).click();

  // Con comunidad: chip de la región y botón para estudiar.
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
  await page.getByText('Estudiar', { exact: true }).click();

  // Temas: se puede estudiar un bloque entero.
  await expect(page.getByText('Elige un tema o estudia un bloque entero.')).toBeVisible();
  await page
    .getByText(/^Todo /)
    .first()
    .click();

  // Nivel: el nivel 1 viene elegido por defecto.
  await page.getByText('Empezar', { exact: true }).click();

  // Pregunta: 4 opciones; por defecto se corrige al momento al elegir.
  await expect(page.getByText('¿Qué especie es?')).toBeVisible();
  const options = page.getByRole('radio');
  await expect(options).toHaveCount(4);
  await options.first().click();
  await expect(page.getByRole('radio', { name: /, respuesta correcta$/ })).toHaveCount(1);
  await expect(page.getByRole('button', { name: /^(Siguiente|Ver resultados)$/ })).toBeEnabled();
});

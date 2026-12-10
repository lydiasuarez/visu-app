import { expect, test, type Page } from '@playwright/test';

import { chooseAndalucia } from './helpers';

/**
 * Niveles de los encabezados, en orden. Solo cuenta lo que el lector de
 * pantalla lee: las pestañas de detrás están `inert` (Playwright sí las ve).
 */
async function outline(page: Page) {
  const headings = page.getByRole('heading');
  await expect(headings.first()).toBeVisible();
  return headings.evaluateAll((els) =>
    els
      .filter((el) => el.closest('[inert]') === null && (el as HTMLElement).offsetParent !== null)
      .map((el) => ({ level: Number(el.getAttribute('aria-level')), text: el.textContent ?? '' })),
  );
}

/** Un solo título de nivel 1, el primero, y sin saltos (1 → 3 no vale). */
async function expectOutline(page: Page, title: string) {
  // Espera a que la pantalla nueva sea la que se lee (las transiciones tardan).
  await expect
    .poll(async () => (await outline(page))[0], { message: `primer encabezado de «${title}»` })
    .toEqual({ level: 1, text: title });
  const items = await outline(page);
  expect(items.filter((h) => h.level === 1)).toHaveLength(1);
  for (let i = 1; i < items.length; i++) {
    expect(items[i].level, `«${items[i].text}» tras «${items[i - 1].text}»`).toBeLessThanOrEqual(
      items[i - 1].level + 1,
    );
  }
  return items;
}

test('cada pantalla tiene un único título principal y los niveles no se saltan', async ({
  page,
}) => {
  await page.goto('/');
  await expectOutline(page, 'Domina el visu, especie a especie');

  await chooseAndalucia(page);
  const home = await expectOutline(page, 'El reto visual de hoy');
  expect(home).toContainEqual({ level: 2, text: 'Sigue aprendiendo' });

  await page.getByRole('tab', { name: 'Practicar' }).click();
  const practicar = await expectOutline(page, 'Practicar');
  expect(practicar).toContainEqual({ level: 2, text: '¿Cómo quieres practicar?' });
  expect(practicar).toContainEqual({ level: 2, text: 'Modos de práctica' });

  await page.getByRole('button', { name: /^Práctica personalizada/ }).click();
  await expectOutline(page, 'Configurar práctica');
  await page.getByRole('button', { name: 'Empezar práctica' }).click();
  await expectOutline(page, '¿Qué especie es?');

  await page.goto('/perfil/premium');
  await expectOutline(page, 'VISU Premium');
});

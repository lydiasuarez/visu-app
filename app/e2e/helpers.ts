import { expect, type Page } from "@playwright/test";

/** Abre la app, pasa la bienvenida, marca Andalucía (la única disponible) y empieza. */
export async function chooseAndalucia(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("checkbox", { name: "Andalucía", exact: true }).click();
  await page.getByRole("button", { name: "Empezar a estudiar" }).click();
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
}

/** Desde el inicio: pestaña Practicar → Por bloque → lista de temas. */
export async function openTopics(page: Page) {
  await chooseAndalucia(page);
  await page.getByRole("tab", { name: "Practicar" }).click();
  await page.getByRole("button", { name: /^Por bloque/ }).click();
  await expect(
    page.getByRole("heading", { name: "Elige qué practicar" }),
  ).toBeVisible();
}

/** Botón que configura una práctica con todo el bloque de Animales. */
export const wholeBlock = (page: Page) =>
  page.getByRole("button", { name: "Practicar todo Animales", exact: true });

/** Centro vertical de un elemento, como fracción de la altura de la ventana (0 arriba, 1 abajo). */
export async function verticalCenter(
  page: Page,
  locator: ReturnType<Page["getByText"]>,
) {
  const box = await locator.boundingBox();
  const height = page.viewportSize()?.height ?? 1;
  return box ? (box.y + box.height / 2) / height : -1;
}

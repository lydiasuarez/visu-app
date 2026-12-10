import { expect, test, type Page } from "@playwright/test";

import { chooseAndalucia, openTopics, wholeBlock } from "./helpers";

const topicsHeading = (page: Page) =>
  page.getByRole("heading", { name: "Elige qué practicar" });

test("las pestañas de abajo llevan a cada sección", async ({ page }) => {
  await chooseAndalucia(page);
  const tab = (name: string) => page.getByRole("tab", { name });

  await tab("Practicar").click();
  await expect(
    page.getByRole("heading", { name: "¿Cómo quieres practicar?" }),
  ).toBeVisible();
  await tab("Recursos").click();
  await expect(
    page.getByRole("heading", { name: "Recursos" }).filter({ visible: true }),
  ).toBeVisible();
  await tab("Perfil").click();
  await expect(
    page.getByRole("heading", { name: "Perfil" }).filter({ visible: true }),
  ).toBeVisible();
  await tab("Inicio").click();
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
});

test("los nombres de las pestañas se ven enteros (no salen recortados)", async ({
  page,
}) => {
  await chooseAndalucia(page);
  for (const name of ["Inicio", "Practicar", "Recursos", "Perfil"]) {
    const label = page
      .getByRole("tab", { name })
      .getByText(name, { exact: true });
    const { scroll, client } = await label.evaluate((el) => ({
      scroll: el.scrollHeight,
      client: el.clientHeight,
    }));
    expect(scroll, name).toBeLessThanOrEqual(client);
  }
});

test('"Cancelar" cierra el nivel y "Salir" abandona el test tras confirmar', async ({
  page,
}) => {
  await openTopics(page);
  await wholeBlock(page).click();
  // Los botones redondos de la cabecera solo llevan icono, pero miden 48 px.
  const cancel = page.getByRole("button", { name: "Cancelar", exact: true });
  const box = await cancel.boundingBox();
  expect(box?.width).toBeGreaterThanOrEqual(48);
  expect(box?.height).toBeGreaterThanOrEqual(48);
  await cancel.click();
  await expect(topicsHeading(page)).toBeVisible();

  await wholeBlock(page).click();
  await page.getByRole("button", { name: "Empezar práctica" }).click();
  await expect(page.getByText("¿Qué especie es?")).toBeVisible();

  // Si se rechaza la confirmación, se sigue en la pregunta.
  page.once("dialog", (d) => d.dismiss());
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await expect(page.getByText("¿Qué especie es?")).toBeVisible();

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  // Se practicaba un bloque elegido en la lista de temas: se vuelve a ella.
  await expect(topicsHeading(page)).toBeVisible();
});

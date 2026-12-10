import { expect, test, type Page } from "@playwright/test";

import { chooseAndalucia } from "./helpers";

async function openResources(page: Page) {
  await chooseAndalucia(page);
  await page.getByRole("tab", { name: "Recursos" }).click();
  await expect(
    page.getByRole("heading", { name: "Todo el temario" }),
  ).toBeVisible();
}

const button = (page: Page, name: RegExp) => page.getByRole("button", { name });

test('los bloques sin datos se ven como "Próximamente" y no se pueden pulsar', async ({
  page,
}) => {
  await openResources(page);
  await expect(button(page, /^Animales\. \d+ fichas$/)).toBeVisible();
  for (const name of ["Plantas", "Hongos", "Rocas", "Minerales", "Fósiles"]) {
    await expect(page.getByLabel(`${name}. Próximamente`)).toBeVisible();
    await expect(
      page.getByRole("button", { name: new RegExp(`^${name}`) }),
    ).toHaveCount(0);
  }
});

test("del bloque a la ficha: grupos, cuadrícula ordenable, ficha y vuelta atrás", async ({
  page,
}) => {
  await openResources(page);
  await button(page, /^Animales\./).click();

  // Grupos del bloque (los temas del catálogo).
  await expect(
    page.getByRole("heading", { name: "Elige un grupo" }),
  ).toBeVisible();
  await expect(button(page, /^Animales II\. /)).toBeVisible();
  await button(page, /^Animales I\. Poríferos y Cnidarios/).click();

  // Cuadrícula: A–Z por defecto; "Por clase" agrupa con encabezados.
  await expect(
    page.getByRole("heading", { name: "Poríferos y Cnidarios" }),
  ).toBeVisible();
  await expect(page.getByRole("radio", { name: "A–Z" })).toBeChecked();
  await expect(page.getByRole("heading", { name: "Antozoos" })).toHaveCount(0);
  await page.getByRole("radio", { name: "Por clase" }).click();
  await expect(page.getByRole("heading", { name: "Antozoos" })).toBeVisible();

  // Ficha: nombre, taxonomía y fotos con flechas (esta especie tiene dos).
  await button(page, /^Actinia equina\./).click();
  await expect(
    page.getByRole("heading", { name: "Actinia equina" }),
  ).toBeVisible();
  await expect(
    page
      .getByText("Actinia roja o tomate de mar")
      .filter({ visible: true })
      .last(),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Taxonomía" })).toBeVisible();
  await expect(page.getByText("Animalia", { exact: true })).toBeVisible();
  await expect(page.getByText("Foto 1 de 2")).toBeVisible();
  await page.getByRole("button", { name: "Foto siguiente" }).click();
  await expect(page.getByText("Foto 2 de 2")).toBeVisible();
  await page.getByRole("button", { name: "Foto siguiente" }).click();
  await expect(page.getByText("Foto 1 de 2")).toBeVisible();

  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(
    page.getByRole("heading", { name: "Poríferos y Cnidarios" }),
  ).toBeVisible();
});

test("el buscador encuentra por nombre común sin tildes y la ficha sugiere parecidas", async ({
  page,
}) => {
  await openResources(page);
  const search = page.getByLabel("Buscar especie o grupo…");

  await search.fill("lince");
  await expect(
    page.getByText("No hay ninguna ficha que coincida con «lince»."),
  ).toBeVisible();

  await search.fill("SOLITARIA");
  await expect(
    page.getByRole("heading", { name: "Explora por bloques" }),
  ).toHaveCount(0);
  await button(page, /^Taenia solium\. Solitaria$/).click();
  await expect(
    page.getByRole("heading", { name: "Taenia solium" }),
  ).toBeVisible();

  // Sin confusiones en el catálogo, se sugieren las más emparentadas.
  await expect(
    page.getByRole("heading", { name: "Se puede confundir con" }),
  ).toBeVisible();
  await button(page, /^Taenia saginata\. Comparten el mismo género$/).click();
  await expect(
    page.getByRole("heading", { name: "Taenia saginata" }),
  ).toBeVisible();

  // Volver dos veces deja el buscador como estaba; borrarlo devuelve los bloques.
  await page.getByRole("button", { name: "Atrás" }).click();
  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(search).toHaveValue("SOLITARIA");
  await page.getByRole("button", { name: "Borrar búsqueda" }).click();
  await expect(
    page.getByRole("heading", { name: "Explora por bloques" }),
  ).toBeVisible();
});

test('una ficha que no existe, abierta por enlace, avisa y "Atrás" lleva a Recursos', async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.goto("/recursos/especie/no-existe");
  await expect(page.getByText("No se ha encontrado esta ficha.")).toBeVisible();
  // Sin historial: antes "Atrás" no hacía nada.
  await page.getByRole("button", { name: "Atrás", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Todo el temario" }),
  ).toBeVisible();
});

test('un tema que no existe, abierto por enlace, tiene "Atrás" que lleva a Recursos', async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.goto("/recursos/tema/no-existe");
  await page.getByRole("button", { name: "Atrás", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Todo el temario" }),
  ).toBeVisible();
});

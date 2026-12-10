import { expect, test, type Page } from "@playwright/test";

import { chooseAndalucia } from "./helpers";

const openDailyChallenge = async (page: Page) => {
  await chooseAndalucia(page);
  await expect(
    page.getByRole("heading", { name: "El reto visual de hoy" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /^Reto del día/ }).click();
  await expect(
    page.getByRole("progressbar", { name: "Pregunta 1 de 1" }),
  ).toBeVisible();
};

/** El reto es la misma especie todo el día: se juega una vez para saber cuál es y se vuelve a empezar. */
async function learnDailySpecies(page: Page): Promise<string> {
  await openDailyChallenge(page);
  await page.getByRole("radio").first().click();
  const label = await page
    .getByRole("radio", { name: /, respuesta correcta$/ })
    .getAttribute("aria-label");
  await page.getByRole("button", { name: "Volver al inicio" }).click();
  await page.getByRole("button", { name: /^Reto del día/ }).click();
  return label!.split(",")[0];
}

test("acertar el reto del día: salta solo al resultado, revela la especie y vuelve al inicio", async ({
  page,
}) => {
  const species = await learnDailySpecies(page);
  await page.getByRole("radio", { name: species, exact: true }).click();

  // Sin "Ver resultados": tras ver la corrección, salta solo al resultado.
  await expect(page.getByRole("heading", { name: "¡Buen ojo!" })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: species, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Respuestas incorrectas" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Repetir fallos" }),
  ).toHaveCount(0);

  // Antes llevaba a Practicar, una pestaña que no se había abierto.
  await page.getByRole("button", { name: "Volver al inicio" }).click();
  await expect(
    page.getByRole("heading", { name: "El reto visual de hoy" }),
  ).toBeVisible();
});

test("fallar el reto del día: lo dice, explica el fallo y deja abrir la ficha", async ({
  page,
}) => {
  const species = await learnDailySpecies(page);
  // Una opción cualquiera que no sea la del día.
  const labels = await page
    .getByRole("radio")
    .evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
  const wrong = labels.find((l) => l !== species)!;
  await page.getByRole("radio", { name: wrong, exact: true }).click();

  await expect(
    page.getByRole("heading", { name: "Hoy se te ha escapado" }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: species, exact: true }),
  ).toBeVisible();

  // El fallo se despliega con la misma explicación que "Ver por qué".
  const row = page.getByRole("button", {
    name: new RegExp(`^${species}\\. Respondiste .+ explicación$`),
  });
  await expect(row).toHaveAttribute("aria-expanded", "false");
  await row.click();
  await expect(row).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByLabel(`La correcta: ${species}`)).toBeVisible();

  await page.getByRole("button", { name: "Descubrir la ficha" }).click();
  await expect(page).toHaveURL(/\/recursos\/especie\//);
  await expect(
    page.getByRole("heading", { name: "Hoy se te ha escapado" }),
  ).toHaveCount(0);
});

test("salir del reto del día vuelve al inicio", async ({ page }) => {
  await openDailyChallenge(page);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "El reto visual de hoy" }),
  ).toBeVisible();
});

test("sin comunidad elegida, un enlace directo lleva a la bienvenida", async ({
  page,
}) => {
  await page.goto("/temas");
  await expect(page.getByLabel("Paso 1 de 3")).toBeVisible();
});

test("con comunidad ya elegida, la bienvenida no vuelve a salir aunque se abra por enlace", async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.goto("/bienvenida");
  await expect(page.getByText(/especies? de examen/)).toBeVisible();
  await expect(page.getByLabel("Paso 1 de 3")).toHaveCount(0);
});

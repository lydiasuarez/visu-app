import { expect, test } from "@playwright/test";

import { openTopics, wholeBlock } from "./helpers";

test("elegir comunidad, tema y nivel, y responder una pregunta", async ({
  page,
}) => {
  // Practicar → Por bloque: se puede practicar un bloque entero.
  await openTopics(page);
  await wholeBlock(page).click();

  // Configurar práctica: la dificultad fácil viene elegida por defecto.
  await page.getByRole("button", { name: "Empezar práctica" }).click();

  // Pregunta: 4 opciones; por defecto se corrige al momento al elegir.
  await expect(page.getByText("¿Qué especie es?")).toBeVisible();
  const options = page.getByRole("radio");
  await expect(options).toHaveCount(4);
  await options.first().click();
  await expect(
    page.getByRole("radio", { name: /, respuesta correcta$/ }),
  ).toHaveCount(1);
  await expect(
    page.getByRole("button", { name: /^(Siguiente|Ver resultados)$/ }),
  ).toBeEnabled();
});

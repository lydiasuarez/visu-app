import { expect, test, type Page } from "@playwright/test";

import { chooseAndalucia, openTopics, verticalCenter } from "./helpers";

test('"Reto rápido" empieza ya un test de 10 preguntas y al salir vuelve a Practicar', async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.getByRole("tab", { name: "Practicar" }).click();
  await page.getByRole("button", { name: /^Reto rápido/ }).click();
  await expect(
    page.getByRole("progressbar", { name: "Pregunta 1 de 10" }),
  ).toBeVisible();

  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Salir", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "¿Cómo quieres practicar?" }),
  ).toBeVisible();
});

test("al terminar un reto rápido, el resumen vuelve a Practicar", async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.getByRole("tab", { name: "Practicar" }).click();
  await page.getByRole("button", { name: /^Reto rápido/ }).click();
  for (let n = 1; n <= 10; n++) {
    await expect(
      page.getByRole("progressbar", { name: `Pregunta ${n} de 10` }),
    ).toBeVisible();
    await page.getByRole("radio").first().click();
    await page
      .getByRole("button", {
        name: n === 10 ? "Ver resultados" : "Siguiente",
        exact: true,
      })
      .click();
  }
  await page.getByRole("button", { name: "Volver a practicar" }).click();
  await expect(
    page.getByRole("heading", { name: "¿Cómo quieres practicar?" }),
  ).toBeVisible();
});

test('"Práctica personalizada" configura todo el temario y "Cancelar" vuelve a Practicar', async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.getByRole("tab", { name: "Practicar" }).click();
  await page.getByRole("button", { name: /^Práctica personalizada/ }).click();
  await expect(
    page.getByRole("heading", { name: "Prepara tu sesión" }),
  ).toBeVisible();
  await expect(
    page.getByText(/^Todo el temario · \d+ especies$/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "¿Cómo quieres practicar?" }),
  ).toBeVisible();
});

test('"Todo" de un grupo configura la práctica de ese grupo', async ({
  page,
}) => {
  await openTopics(page);
  await page
    .getByRole("button", { name: /^Practicar todo Animales I:/ })
    .click();
  await expect(
    page.getByRole("heading", { name: "Prepara tu sesión" }),
  ).toBeVisible();
  await expect(
    page.getByText(/^Animales I: .+ · \d+ especies?$/),
  ).toBeVisible();
});

test("si se piden más preguntas de las que hay, avisa y usa todas las especies", async ({
  page,
}) => {
  await openTopics(page);
  const row = page.getByRole("button", { name: /^Poríferos\. \d+ especies?$/ });
  const available = Number(
    (await row.getAttribute("aria-label"))?.match(/(\d+) especies?$/)?.[1],
  );
  expect(available).toBeLessThan(30);
  await row.click();

  await page.getByRole("radio", { name: "30 preguntas" }).click();
  await expect(
    page.getByText(
      new RegExp(`^Este tema tiene ${available} especies?: se usarán`),
    ),
  ).toBeVisible();
  await page.getByRole("button", { name: "Empezar práctica" }).click();
  await expect(
    page.getByRole("progressbar", { name: `Pregunta 1 de ${available}` }),
  ).toBeVisible();
});

/**
 * Juega una ronda (corrección al momento) y devuelve las especies falladas.
 * Si solo una opción está entre las que se sabe que tocan, es la correcta.
 */
async function playRound(page: Page, known: Set<string>): Promise<Set<string>> {
  const progress = page.getByRole("progressbar", {
    name: /^Pregunta 1 de \d+$/,
  });
  const total = Number(
    (await progress.getAttribute("aria-label"))!.split(" de ")[1],
  );
  const missed = new Set<string>();
  for (let n = 1; n <= total; n++) {
    await expect(
      page.getByRole("progressbar", { name: `Pregunta ${n} de ${total}` }),
    ).toBeVisible();
    const names = (await page
      .getByRole("radio")
      .evaluateAll((els) =>
        els.map((e) => e.getAttribute("aria-label")!),
      )) as string[];
    const candidates = names.filter((name) => known.has(name));
    await page
      .getByRole("radio", { name: candidates[0] ?? names[0], exact: true })
      .click();
    const correct = (await page
      .getByRole("radio", { name: /, respuesta correcta$/ })
      .getAttribute("aria-label"))!.split(",")[0];
    if (
      await page
        .getByRole("radio", { name: /, tu respuesta, incorrecta$/ })
        .count()
    ) {
      missed.add(correct);
    }
    await page
      .getByRole("button", {
        name: n === total ? "Ver resultados" : "Siguiente",
        exact: true,
      })
      .click();
  }
  return missed;
}

test('repetir los fallos hasta acertarlos todos muestra "¡Sin fallos!" y ya no ofrece repetir', async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.getByRole("tab", { name: "Practicar" }).click();
  await page.getByRole("button", { name: /^Reto rápido/ }).click();

  let missed = await playRound(page, new Set());
  let rounds = 0;
  for (; missed.size > 0 && rounds < 8; rounds++) {
    await expect(
      page.getByRole("heading", { name: "Respuestas incorrectas" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Repetir fallos" }).click();
    missed = await playRound(page, missed);
  }

  expect(missed.size).toBe(0);
  expect(
    rounds,
    'se ha pasado al menos una vez por "Repetir fallos"',
  ).toBeGreaterThan(0);
  await expect(page.getByText("¡Sin fallos!")).toBeVisible();
  await expect(
    page.getByRole("img", { name: /^(\d+) de \1 aciertos, 100 %/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Respuestas incorrectas" }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Repetir fallos" }),
  ).toHaveCount(0);
});

test("en una pantalla alta, los modos de práctica quedan abajo, cerca del pulgar", async ({
  page,
}) => {
  await chooseAndalucia(page);
  await page.getByRole("tab", { name: "Practicar" }).click();
  const modes = page.getByRole("button", { name: /^Por bloque/ });
  await expect(modes).toBeVisible();
  // El contenido no se queda todo pegado arriba: el último modo está en la parte baja.
  await expect.poll(() => verticalCenter(page, modes)).toBeGreaterThan(0.7);
});

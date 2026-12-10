import { expect, test, type Page } from "@playwright/test";

import { openTopics, wholeBlock } from "./helpers";

type Correction = "Al momento" | "Al final";

/** Abre la primera pregunta de una sesión de 10 (tamaño por defecto) del primer bloque. */
async function openQuestion(page: Page, correction: Correction) {
  await openTopics(page);
  await wholeBlock(page).click();
  // Interruptor de corrección: al elegir una posición, la otra se desactiva.
  const other: Correction =
    correction === "Al momento" ? "Al final" : "Al momento";
  await page.getByRole("radio", { name: correction, exact: true }).click();
  await expect(
    page.getByRole("radio", { name: correction, exact: true }),
  ).toBeChecked();
  await expect(
    page.getByRole("radio", { name: other, exact: true }),
  ).not.toBeChecked();
  await page.getByRole("button", { name: "Empezar práctica" }).click();
  await expect(page.getByText("¿Qué especie es?")).toBeVisible();
}

const progress = (page: Page, n: number) =>
  page.getByRole("progressbar", { name: `Pregunta ${n} de 10` });
const markedCorrect = (page: Page) =>
  page.getByRole("radio", { name: /, respuesta correcta$/ });
const markedWrong = (page: Page) =>
  page.getByRole("radio", { name: /, tu respuesta, incorrecta$/ });
const nextButton = (page: Page) =>
  page.getByRole("button", { name: "Siguiente", exact: true });

test('al momento: elegir corrige ya, bloquea las opciones y solo queda "Siguiente"', async ({
  page,
}) => {
  await openQuestion(page, "Al momento");
  await expect(progress(page, 1)).toHaveAttribute("aria-valuenow", "1");
  await expect(nextButton(page)).toBeDisabled();

  const options = page.getByRole("radio");
  await options.first().click();
  await expect(markedCorrect(page)).toHaveCount(1);
  for (const option of await options.all()) await expect(option).toBeDisabled();

  await nextButton(page).click();
  await expect(progress(page, 2)).toBeVisible();
  await expect(markedCorrect(page)).toHaveCount(0);
});

test("la foto y las respuestas ocupan siempre el mismo sitio de una pregunta a otra", async ({
  page,
}) => {
  await openQuestion(page, "Al final");
  // Posición y tamaño de la foto y de cada opción (las fotos y los nombres cambian).
  const layout = async () => {
    // Medir con las fotos ya cargadas (antes, la tarjeta cambiaba de tamaño al cargar).
    await page.waitForFunction(() =>
      [...document.images].every((img) => img.complete),
    );
    await page.waitForTimeout(300);
    const boxes = [
      await page
        .getByRole("img", { name: "Foto de la especie a identificar" })
        .boundingBox(),
    ];
    for (const option of await page.getByRole("radio").all())
      boxes.push(await option.boundingBox());
    return boxes;
  };
  const first = await layout();
  for (let n = 2; n <= 10; n++) {
    await page.getByRole("radio").first().click();
    await nextButton(page).click();
    await expect(progress(page, n)).toBeVisible();
    expect(await layout()).toEqual(first);
  }
});

test('al momento: sesión completa con "Ver por qué", nota exacta y "Repetir fallos"', async ({
  page,
}) => {
  await openQuestion(page, "Al momento");
  let fails = 0;

  for (let n = 1; n <= 10; n++) {
    await expect(progress(page, n)).toBeVisible();
    await page.getByRole("radio").first().click();
    await expect(markedCorrect(page)).toHaveCount(1);

    const why = page.getByRole("button", { name: "Ver por qué" });
    if ((await markedWrong(page).count()) === 0) {
      await expect(why).toHaveCount(0);
    } else if (fails++ === 0) {
      // Primer fallo: la explicación compara la foto correcta con la elegida.
      const name = async (marked: ReturnType<typeof markedCorrect>) =>
        (await marked.getAttribute("aria-label"))!.split(",")[0];
      const correct = await name(markedCorrect(page));
      const chosen = await name(markedWrong(page));
      await why.click();
      await expect(
        page.getByText("No la confundas con", { exact: true }),
      ).toBeVisible();
      await expect(page.getByLabel(`La correcta: ${correct}`)).toBeVisible();
      await expect(page.getByLabel(`La que elegiste: ${chosen}`)).toBeVisible();
    }
    await page
      .getByRole("button", {
        name: n === 10 ? "Ver resultados" : "Siguiente",
        exact: true,
      })
      .click();
  }

  // Cada pregunta cuenta una vez: los aciertos marcados en verde = la nota.
  await expect(
    page.getByLabel(new RegExp(`^${10 - fails} de 10 aciertos`)),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Este ha sido tu resultado" }),
  ).toBeVisible();
  await expect(
    page.getByText("Animales · 10 preguntas", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(fails === 1 ? "1 fallo" : `${fails} fallos`, {
      exact: true,
    }),
  ).toBeVisible();

  // Eligiendo siempre la primera, acertar las 10 es casi imposible ((1/4)^10): habrá fallos.
  expect(fails).toBeGreaterThan(0);

  // "Repetir fallos": una pregunta por especie fallada, con la corrección al momento.
  await page.getByRole("button", { name: "Repetir fallos" }).click();
  for (let n = 1; n <= fails; n++) {
    await expect(
      page.getByRole("progressbar", { name: `Pregunta ${n} de ${fails}` }),
    ).toBeVisible();
    await page.getByRole("radio").first().click();
    await expect(markedCorrect(page)).toHaveCount(1);
    await page
      .getByRole("button", {
        name: n === fails ? "Ver resultados" : "Siguiente",
        exact: true,
      })
      .click();
  }

  // Sigue siendo la práctica de un bloque elegido en la lista: se vuelve a ella.
  await page.getByRole("button", { name: "Volver a temas" }).click();
  await expect(
    page.getByRole("heading", { name: "Elige qué practicar" }),
  ).toBeVisible();
});

test("al final: no corrige, guarda la última opción elegida y la nota cuenta una por pregunta", async ({
  page,
}) => {
  await openQuestion(page, "Al final");
  const finals: string[] = [];

  for (let n = 1; n <= 10; n++) {
    await expect(progress(page, n)).toBeVisible();
    const options = page.getByRole("radio");
    const last = n === 10;
    const next = page.getByRole("button", {
      name: last ? "Ver resultados" : "Siguiente",
      exact: true,
    });
    await expect(next).toBeDisabled();

    // Se cambia de opinión: solo debe guardarse la segunda.
    await options.first().click();
    await options.nth(1).click();
    await expect(options.nth(1)).toBeChecked();
    await expect(options.first()).not.toBeChecked();
    finals.push((await options.nth(1).getAttribute("aria-label"))!);
    // Nunca se revela la correcta ni el fallo.
    await expect(markedCorrect(page)).toHaveCount(0);
    await expect(markedWrong(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Ver por qué" })).toHaveCount(
      0,
    );

    await next.click();
  }

  const score = page.getByLabel(/^\d+ de 10 aciertos/);
  await expect(score).toBeVisible();
  const hits = Number((await score.getAttribute("aria-label"))!.split(" ")[0]);
  // Los fallos listados son respuestas elegidas en último lugar.
  const answered = await page.getByText(/^Respondiste /).allTextContents();
  expect(answered).toHaveLength(10 - hits);
  for (const line of answered)
    expect(finals).toContain(line.replace("Respondiste ", ""));
});

import { expect, test, type Page } from "@playwright/test";

import { chooseAndalucia, verticalCenter } from "./helpers";

async function openProfile(page: Page) {
  await chooseAndalucia(page);
  await page.getByRole("tab", { name: "Perfil" }).click();
  await expect(page.getByRole("heading", { name: "Perfil" })).toBeVisible();
}

test("el perfil muestra las comunidades elegidas y el acceso de la beta, sin datos inventados", async ({
  page,
}) => {
  await openProfile(page);
  await expect(page.getByText("Opositor/a · Andalucía")).toBeVisible();
  await expect(page.getByText("Acceso completo durante la beta")).toBeVisible();

  // Lo que aún no existe se ve, pero desactivado.
  for (const name of ["Objetivo diario", "Recordatorios", "Apariencia"]) {
    await expect(
      page.getByRole("button", { name: `${name}. Próximamente` }),
    ).toBeDisabled();
  }
});

test('"Región y examen" abre el selector de comunidades con la elegida marcada', async ({
  page,
}) => {
  await openProfile(page);
  await page.getByRole("button", { name: /^Región y examen/ }).click();
  await expect(
    page.getByRole("checkbox", { name: "Andalucía", exact: true }),
  ).toBeChecked();

  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByText("Opositor/a · Andalucía")).toBeVisible();
});

test("Premium: el interruptor cambia el precio y la prueba gratis no cobra nada", async ({
  page,
}) => {
  await openProfile(page);
  await page.getByRole("button", { name: /^VISU Premium/ }).click();
  await expect(
    page.getByRole("heading", { name: "Todo VISU, a tu ritmo" }),
  ).toBeVisible();

  // Por defecto, el anual: 47,88 € al año = 3,99 € al mes.
  const anual = page.getByRole("radio", { name: /^Anual/ });
  const mensual = page.getByRole("radio", { name: "Mensual" });
  await expect(anual).toBeChecked();
  await expect(page.getByText("3,99 €", { exact: true })).toBeVisible();
  await expect(
    page.getByText("47,88 € facturados una vez al año"),
  ).toBeVisible();

  await mensual.click();
  await expect(mensual).toBeChecked();
  await expect(page.getByText("6,99 €", { exact: true })).toBeVisible();
  await expect(page.getByText("3,99 €", { exact: true })).toHaveCount(0);

  let message = "";
  page.once("dialog", async (d) => {
    message = d.message();
    await d.accept();
  });
  await page.getByRole("button", { name: "Probar 7 días gratis" }).click();
  await expect
    .poll(() => message)
    .toContain("Las suscripciones llegarán pronto");

  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(page.getByText("Opositor/a · Andalucía")).toBeVisible();
});

test("el panel del revisor se abre desde el perfil y está vacío sin incidencias inventadas", async ({
  page,
}) => {
  await openProfile(page);
  await page.getByRole("button", { name: /^Panel del revisor/ }).click();
  await expect(
    page.getByRole("heading", { name: "Incidencias" }),
  ).toBeVisible();
  const empty = page.getByText("No hay incidencias por revisar");
  await expect(empty).toBeVisible();
  // El aviso ocupa el centro de la pantalla, no queda pegado bajo las pestañas.
  await expect.poll(() => verticalCenter(page, empty)).toBeGreaterThan(0.4);

  await page.getByRole("radio", { name: "Resueltas" }).click();
  await expect(
    page.getByText("Todavía no hay incidencias resueltas"),
  ).toBeVisible();

  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(page.getByRole("heading", { name: "Perfil" })).toBeVisible();
});

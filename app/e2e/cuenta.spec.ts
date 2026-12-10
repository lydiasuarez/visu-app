import { expect, test, type Page } from "@playwright/test";

import { fakeSupabase, type FakeOptions } from "./fakeSupabase";

/**
 * Acceso y cuenta con un Supabase simulado (servidor de pruebas «cuenta»).
 * Sin Supabase, la app entra sin acceso como siempre: lo prueban los demás archivos.
 */

const title = (page: Page, name: string) =>
  page.getByRole("heading", { name, level: 1 });

async function signIn(page: Page, options: FakeOptions = {}) {
  const fake = await fakeSupabase(page, options);
  await page.goto("/");
  await expect(title(page, "Entra en VISU")).toBeVisible();
  await page.getByLabel("Tu email").fill("  Ana@Correo.es ");
  await page.getByRole("button", { name: "Enviarme un código" }).click();
  await expect(title(page, "Escribe el código")).toBeVisible();
  // Al completar las 6 cifras entra solo (también si el móvil rellena el código).
  await page.getByLabel("Código de 6 cifras").fill("123 456");
  return fake;
}

/** Abre la pestaña Perfil y espera las filas de la cuenta. */
async function openProfile(page: Page) {
  await page.getByRole("tab", { name: "Perfil" }).click();
  await expect(
    page.getByRole("button", { name: /^Cerrar sesión/ }),
  ).toBeVisible();
}

test("las pruebas no pueden llegar nunca al Supabase real", async ({
  page,
}) => {
  await page.goto("/");
  const reached = await page.evaluate(() =>
    fetch("https://qriddmyhuqhuxopqfaey.supabase.co/auth/v1/health").then(
      () => true,
      () => false,
    ),
  );
  expect(reached).toBe(false);
});

test("cuenta nueva: errores en español, código por email y después la bienvenida", async ({
  page,
}) => {
  const fake = await fakeSupabase(page);
  await page.goto("/recursos");
  // Sin sesión no se ve nada de la app, ni por un enlace directo.
  await expect(title(page, "Entra en VISU")).toBeVisible();

  await page.getByRole("button", { name: "Enviarme un código" }).click();
  await expect(page.getByRole("alert")).toHaveText(/Escribe un email válido/);

  await page.getByLabel("Tu email").fill("  Ana@Correo.es ");
  await page.getByRole("button", { name: "Enviarme un código" }).click();
  await expect(title(page, "Escribe el código")).toBeVisible();
  await expect(
    page.getByText(
      /Te lo hemos enviado a Ana@Correo\.es\..*Sirve durante 10 minutos\./,
    ),
  ).toBeVisible();
  const otp = fake.calls.find((c) => c.path === "/auth/v1/otp");
  expect(otp?.body).toMatchObject({
    email: "ana@correo.es",
    create_user: true,
  });

  // Código incompleto y código equivocado: mensajes claros, nunca el texto en inglés.
  await page.getByLabel("Código de 6 cifras").fill("12");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Escribe las 6 cifras del código.",
  );
  await page.getByLabel("Código de 6 cifras").fill("999999");
  await expect(page.getByRole("alert")).toHaveText(
    /no es correcto o ha caducado/,
  );
  await expect(page.getByText(/Token has expired/)).toHaveCount(0);

  // Pegar el código con espacios también vale y entra solo; la cuenta nueva no tiene comunidades.
  await page.getByLabel("Código de 6 cifras").fill("123 456");
  await expect(title(page, "Domina el visu, especie a especie")).toBeVisible();

  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("checkbox", { name: "Andalucía", exact: true }).click();
  await page.getByRole("button", { name: "Empezar a estudiar" }).click();
  await expect(title(page, "El reto visual de hoy")).toBeVisible();
  // La comunidad elegida se guarda en la cuenta.
  await expect
    .poll(
      () =>
        fake.calls.find((c) => c.path === "/rest/v1/rpc/set_my_regions")?.body,
    )
    .toEqual({ region_ids: ["andalucia"] });
});

test('reenviar el código: cuenta atrás de un minuto y "Usar otro email" conserva el email', async ({
  page,
}) => {
  await page.clock.install();
  const fake = await fakeSupabase(page);
  await page.goto("/");
  await page.getByLabel("Tu email").fill("ana@correo.es");
  await page.getByRole("button", { name: "Enviarme un código" }).click();

  // Supabase solo deja pedir un código por minuto: hasta entonces, el botón cuenta atrás.
  const resend = page.getByRole("button", { name: /^Reenviar el código/ });
  await expect(resend).toHaveText("Reenviar el código en 60 s");
  await expect(resend).toBeDisabled();
  await page.clock.runFor(20_000);
  await expect(resend).toHaveText("Reenviar el código en 40 s");
  await page.clock.runFor(41_000);
  await expect(resend).toHaveText("Reenviar el código");
  await resend.click();
  await expect(
    page.getByText(/código nuevo\. Los anteriores ya no sirven/),
  ).toBeVisible();
  expect(fake.calls.filter((c) => c.path === "/auth/v1/otp")).toHaveLength(2);

  await page.getByRole("button", { name: "Usar otro email" }).click();
  await expect(title(page, "Entra en VISU")).toBeVisible();
  await expect(page.getByLabel("Tu email")).toHaveValue("ana@correo.es");
});

test("si Supabase pide esperar, dice cuántos segundos y que el último código sirve", async ({
  page,
}) => {
  await page.clock.install();
  await fakeSupabase(page, { otpWaitSeconds: 37 });
  await page.goto("/");
  await page.getByLabel("Tu email").fill("ana@correo.es");
  await page.getByRole("button", { name: "Enviarme un código" }).click();
  await expect(page.getByRole("alert")).toHaveText(
    "Espera 37 segundos para pedir otro código. El último que te llegó sigue sirviendo.",
  );
  // Ya tiene un código: puede escribirlo, y el botón espera esos segundos.
  await expect(title(page, "Escribe el código")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^Reenviar el código/ }),
  ).toHaveText("Reenviar el código en 37 s");
});

test("una cuenta con comunidades entra directa al inicio, sin pasar por la bienvenida", async ({
  page,
}) => {
  const seen: string[] = [];
  page.on("framenavigated", (frame) => seen.push(frame.url()));
  await signIn(page, { accountRegions: ["andalucia"] });
  await expect(title(page, "El reto visual de hoy")).toBeVisible();
  expect(seen.some((url) => url.includes("/bienvenida"))).toBe(false);
});

test("cerrar sesión vuelve al acceso y no deja nada de la cuenta en el móvil", async ({
  page,
}) => {
  const fake = await signIn(page, { accountRegions: ["andalucia"] });
  await openProfile(page);
  await expect(
    page.getByRole("button", { name: "Cerrar sesión. ana@correo.es" }),
  ).toBeVisible();

  // Sin nada pendiente de subir no hace falta preguntar.
  await page.getByRole("button", { name: /^Cerrar sesión/ }).click();
  await expect(title(page, "Entra en VISU")).toBeVisible();
  await expect
    .poll(() => fake.calls.some((c) => c.path === "/auth/v1/logout"))
    .toBe(true);

  await page.reload();
  await expect(title(page, "Entra en VISU")).toBeVisible();
});

test("con sesiones sin subir, avisa antes de cerrar sesión y se puede cancelar", async ({
  page,
}) => {
  await signIn(page, { accountRegions: ["andalucia"], uploadFails: true });
  await page.getByRole("tab", { name: "Practicar" }).click();
  await page.getByRole("button", { name: /^Reto rápido/ }).click();
  for (let n = 1; n <= 10; n++) {
    await page.getByRole("radio").first().click();
    await page
      .getByRole("button", {
        name: n === 10 ? "Ver resultados" : "Siguiente",
        exact: true,
      })
      .click();
  }
  await page.getByRole("button", { name: "Volver a practicar" }).click();
  await openProfile(page);

  const dialog = page.waitForEvent("dialog");
  await page.getByRole("button", { name: /^Cerrar sesión/ }).click();
  const warning = await dialog;
  expect(warning.message()).toContain(
    "Tienes 1 sesión sin guardar en la nube. Si cierras la sesión se perderá.",
  );
  await warning.dismiss();
  // Cancelado: sigue dentro.
  await expect(
    page.getByRole("button", { name: /^Borrar mi cuenta/ }),
  ).toBeEnabled();
  await expect(title(page, "Perfil")).toBeVisible();
});

test("borrar la cuenta: pide confirmación, sin conexión avisa y no borra nada", async ({
  page,
}) => {
  await signIn(page, { accountRegions: ["andalucia"], deleteFails: true });
  await openProfile(page);

  const messages: string[] = [];
  page.on("dialog", (d) => {
    messages.push(d.message());
    void d.accept();
  });
  await page.getByRole("button", { name: /^Borrar mi cuenta/ }).click();
  await expect.poll(() => messages.length).toBe(2);
  expect(messages[0]).toContain(
    "Se borrarán tu cuenta y todo tu historial. No se puede deshacer.",
  );
  expect(messages[1]).toContain("Hace falta conexión a internet");
  await expect(title(page, "Perfil")).toBeVisible();
});

test("borrar la cuenta con conexión vuelve al acceso", async ({ page }) => {
  const fake = await signIn(page, { accountRegions: ["andalucia"] });
  await openProfile(page);
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: /^Borrar mi cuenta/ }).click();
  await expect(title(page, "Entra en VISU")).toBeVisible();
  expect(
    fake.calls.some((c) => c.path === "/rest/v1/rpc/delete_my_account"),
  ).toBe(true);
});

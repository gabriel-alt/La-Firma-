import { test, expect } from "@playwright/test";
for (const width of [360, 768, 1440]) {
  test("Catálogo a " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    page.setDefaultTimeout(4500);
    await page.goto("/");
    const cards = page.locator("article");
    await expect(cards).toHaveCount(13);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.locator(".avanzados summary").click();
    await page.getByLabel("Recámaras").selectOption("3");
    await page.getByLabel("Baños").selectOption("2");
    await expect(cards).toHaveCount(2);
    await page.getByRole("combobox", { name: "Zona" }).selectOption("EL JOBO");
    await expect(cards).toHaveCount(1);
    await page.getByLabel("Superficie mínima").fill("80");
    await expect(cards).toHaveCount(0);
    await page.getByLabel("Superficie máxima").fill("40");
    await expect(page.getByRole("alert")).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.getByRole("button", { name: "Limpiar" }).click();
    await page.getByLabel("Operación").selectOption("Renta");
    await expect(cards).toHaveCount(3);
    await page.getByRole("button", { name: "Limpiar" }).click();
    await page.getByLabel("Precio total máximo").fill("3000");
    await expect(cards).toHaveCount(1);
    await page.getByRole("button", { name: "Limpiar" }).click();
    await page.getByPlaceholder("Colonia o ciudad").fill("rio medio");
    await expect(cards).toHaveCount(1);
    await page.locator(".heart").click();
    await page.reload();
    await page.getByRole("button", { name: "Favoritos (1)" }).click();
    await expect(cards).toHaveCount(1);
    await page.locator("h3 a").click();
    await expect(page.locator("body")).not.toContainText(
      /Catálogo histórico|Sin verificar|Imagen ilustrativa|Vista de demostración/i,
    );
    for (const red of ["Facebook", "X", "LinkedIn"]) {
      const href = await page
        .getByRole("link", { name: "Compartir en " + red, exact: true })
        .getAttribute("href");
      expect(decodeURIComponent(href)).toContain(page.url());
    }
    await page.getByLabel("Nombre completo").fill("Prueba");
    await page.getByLabel("Correo").fill("test@example.org");
    await page.getByLabel("Mensaje").fill("Detalles");
    await page.getByText("Enviar consulta").click();
    await expect(
      page.getByText("Gracias. Recibimos tu consulta."),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
}

test("La portada y la ficha mantienen el diseño mientras carga Vue", async ({
  page,
}) => {
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  page.on("console", (m) => {
    if (/hydration/i.test(m.text())) errores.push(m.text());
  });
  await page.setViewportSize({ width: 390, height: 790 });
  for (const path of ["/", "/propiedades/1"]) {
    let liberar;
    const espera = new Promise((resolve) => {
      liberar = resolve;
    });
    await page.route("**/*.js", async (r) => {
      await espera;
      await r.continue();
    });
    await page.goto(path, { waitUntil: "commit" });
    const portada = page.locator(".hero");
    const ficha = page.locator("dialog.ficha");
    try {
      await expect(portada).toHaveCSS("position", "relative");
      await expect(page.locator("#app > p")).toHaveCount(0);
      if (path !== "/") await expect(ficha).toBeVisible();
      await portada.evaluate((el) => {
        window.primeraPortada = el;
      });
      const alto = (await portada.boundingBox()).height;
      liberar();
      await page.waitForLoadState("load");
      await expect
        .poll(() => page.evaluate(() => document.documentElement.dataset.vue))
        .toBe("listo");
      expect(await portada.evaluate((el) => el === window.primeraPortada)).toBe(
        true,
      );
      expect((await portada.boundingBox()).height).toBeCloseTo(alto, 0);
      if (path !== "/")
        await expect(page.locator("dialog:modal")).toHaveCount(1);
    } finally {
      liberar();
      await page.unroute("**/*.js");
    }
  }
  expect(errores).toEqual([]);
});

test("Tema del visitante, sistema y persistencia antes de Vue", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 810 });
  await page.goto("/");
  const tema = page.getByLabel("Tema de visualización");
  async function comprobarMenus() {
    const texto = await page
      .locator("body")
      .evaluate((el) => getComputedStyle(el).color);
    const errores = await page.locator("select, select option").evaluateAll(
      (elementos, esperado) =>
        elementos
          .filter((el) => {
            const estilo = getComputedStyle(el);
            return (
              estilo.color !== esperado ||
              estilo.backgroundColor === estilo.color
            );
          })
          .map((el) => el.textContent.trim()),
      texto,
    );
    expect(errores).toEqual([]);
  }
  await tema.selectOption("oscuro");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
  await comprobarMenus();
  await page.route("**/*.js", (r) => r.abort());
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute(
    "data-preferencia",
    "oscuro",
  );
  await page.unroute("**/*.js");
  await page.reload();
  await expect(tema).toHaveValue("oscuro");
  await tema.selectOption("claro");
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await comprobarMenus();
  const fondo = () =>
    page.locator("body").evaluate((el) => getComputedStyle(el).backgroundColor);
  const claro = await fondo();
  await tema.selectOption("sistema");
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await fondo()).not.toBe(claro);
  await page.emulateMedia({ colorScheme: "light" });
  expect(await fondo()).toBe(claro);
  await tema.selectOption("");
  await expect(page.locator("html")).not.toHaveAttribute("data-preferencia");
});

test("Aviso de privacidad desde el pie y la ficha", async ({ page }) => {
  await page.goto("/");
  await page.locator("footer").getByText("Aviso de privacidad").click();
  await expect(page.locator("h1")).toHaveText("Aviso de privacidad");
  await expect(page.getByText(/derechos ARCO/)).toBeVisible();
  await page.goto("/propiedades/1");
  await page.getByLabel("Mensaje").fill("Quiero conocer la casa");
  const popup = page.waitForEvent("popup");
  await page.locator("dialog").getByText("Aviso de privacidad").click();
  const aviso = await popup;
  await expect(aviso.locator("h1")).toHaveText("Aviso de privacidad");
  await aviso.close();
  await expect(page.getByLabel("Mensaje")).toHaveValue(
    "Quiero conocer la casa",
  );
});
test("Contacto abre el formulario desde el menú móvil y Nosotros", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  for (const zona of ["nav", "#nosotros"]) {
    await page.goto("/");
    if (zona === "nav") await page.locator(".menu").click();
    await page.locator(zona).getByRole("link", { name: "Contacto" }).click();
    await expect(page).toHaveURL(/\/asesoria$/);
    await expect(page.locator("form [required]")).toHaveCount(4);
  }
});
test("Menú fijo móvil y solicitud de asesoría", async ({ page }) => {
  page.setDefaultTimeout(4500);
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/");
  await page.locator("footer").scrollIntoViewIfNeeded();
  await expect(page.locator(".identidad")).toBeInViewport();
  await page.locator(".menu").click();
  await page.locator("nav button").first().click();
  await page
    .locator(".servicios button")
    .filter({ hasText: "Asesoría" })
    .click();
  await expect(page).toHaveURL(/\/asesoria$/);
  await page.getByLabel("Nombre").fill("Ana");
  await page.getByLabel("Teléfono").fill("123");
  await page.getByLabel("Correo electrónico").fill("ana@example.org");
  await page.getByLabel("Comentario").fill("Quiero rentar");
  await page.getByRole("button", { name: "Solicitar asesoría" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByLabel("Teléfono").fill("2291234567");
  await page.getByRole("button", { name: "Solicitar asesoría" }).click();
  await expect(page.getByRole("status")).toContainText("Recibimos");
});

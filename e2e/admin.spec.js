import { test, expect } from "@playwright/test";
import sharp from "sharp";
test("Activación, publicación, fotos, seguimiento y permisos", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  page.setDefaultTimeout(4500);
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).click();
  const fill = (label, text) => page.getByLabel(label).fill(text);
  const pass = "Temporal-solo-pruebas";
  await page.goto("/admin");
  await fill("Código", "test-local");
  await fill("Usuario", "admin");
  await fill("Contraseña", pass);
  await click("Crear y entrar");
  await expect(page.getByText("Resumen de actividad")).toBeVisible();
  await expect(page.locator(".chart")).toBeVisible();
  await click("Propiedades");
  await click("Nueva propiedad");
  await fill("Título", "Casa de prueba");
  await fill("Precio", "2400000");
  await fill("Descripción", "Con patio");
  await fill("Ubicación", "Veracruz");
  await page.getByLabel("Disponibilidad").selectOption("Disponible");
  await fill("Superficie", "123");
  await click("Guardar borrador");
  await expect(page.getByText("Ficha guardada.")).toBeVisible();
  await fill("Descripción", "Con patio y jardín");
  await click("Guardar cambios");
  await expect(page.getByLabel("Descripción")).toBeEnabled();
  const archivo = {
    name: "prueba.png",
    mimeType: "image/png",
    buffer: await sharp({
      create: { width: 64, height: 64, channels: 3, background: "#555" },
    })
      .png()
      .toBuffer(),
  };
  await expect(page.locator("input[type=file]")).toBeEnabled();
  await page.locator("input[type=file]").setInputFiles([archivo, archivo]);
  await expect(page.getByText("Fotos guardadas.")).toBeVisible();
  const portadaAnterior = await page
    .locator(".mini img")
    .first()
    .getAttribute("src");
  await click("Hacer portada");
  await expect(page.getByText("Orden actualizado.")).toBeVisible();
  await expect(page.locator(".mini img").first()).not.toHaveAttribute(
    "src",
    portadaAnterior,
  );
  await click("Vista previa");
  await expect(page.getByText("123 m²")).toBeVisible();
  await click("Cerrar");
  await click("Sitio");
  await page
    .locator("summary")
    .filter({ hasText: "Aviso de privacidad" })
    .click();
  await fill("Nombre legal del responsable", "Empresa de prueba");
  await fill("Domicilio del responsable", "Calle de prueba 12");
  await fill("Correo de privacidad", "privacidad@example.org");
  await page.getByText("Apariencia y colores").click();
  await click("Manglar");
  await page.getByLabel("Tema predeterminado").selectOption("oscuro");
  await page.getByLabel("Fuente de títulos").selectOption("clasica");
  await fill("Título principal", "Una nueva portada");
  await page.getByText("Redes sociales", { exact: true }).click();
  await fill("Instagram", "https://instagram.com.example.org/perfil");
  await expect(page.getByRole("alert")).toBeVisible();
  await fill("Instagram", "https://www.instagram.com/perfil");
  await click("Publicar cambios");
  await expect(page.getByText("Sitio publicado.")).toBeVisible();
  const avisoPrivacidad = await (await request.get("/privacidad")).text();
  expect(avisoPrivacidad).toContain("Empresa de prueba");
  expect(avisoPrivacidad).toContain("Calle de prueba 12");
  expect(avisoPrivacidad).toContain("mailto:privacidad@example.org");
  expect((await (await request.get("/api/sitio")).json()).titulo).toBe(
    "Una nueva portada",
  );
  await page.getByText("Imágenes y logotipo").click();
  const vista = page.getByAltText("Vista previa del favicon");
  const subirIcono = page.getByLabel("Favicon personalizado", { exact: true });
  await subirIcono.setInputFiles(archivo);
  await expect(vista).toHaveAttribute("src", /favicon\/32\.png\?v=/);
  const anterior = await vista.getAttribute("src");
  await subirIcono.setInputFiles(archivo);
  await expect(vista).not.toHaveAttribute("src", anterior);
  await page.getByLabel("Logotipo", { exact: true }).setInputFiles(archivo);
  await expect(page.getByAltText("Logotipo", { exact: true })).toBeVisible();
  await page.getByLabel("Usar el logotipo como favicon").check();
  await expect(vista).toHaveAttribute("src", /logo\/32\.png/);
  await click("Publicar cambios");
  await expect(page.getByText("Sitio publicado.")).toBeVisible();
  const html = await (await request.get("/privacidad")).text();
  for (const lado of [32, 180, 192]) {
    const href = await page
      .locator(`link[sizes="${lado}x${lado}"]`)
      .getAttribute("href");
    expect(href).toContain("/logo/");
    expect(html).toContain(href);
    const png = await (await request.get(href)).body();
    expect(await sharp(png).metadata()).toMatchObject({
      format: "png",
      width: lado,
      height: lado,
    });
  }
  await page.getByLabel("Foto de portada").setInputFiles(archivo);
  await expect(page.getByText("Imagen actualizada.")).toBeVisible();
  const recurso = (await (await request.get("/api/sitio")).json()).archivos
    .portada;
  expect((await request.get(recurso)).headers()["content-type"]).toBe(
    "image/webp",
  );
  await page.goto("/");
  await expect(page.locator('a[href="/admin"]')).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Instagram" })).toHaveAttribute(
    "href",
    "https://www.instagram.com/perfil",
  );
  await expect(page.getByRole("link", { name: "Facebook" })).toHaveCount(0);
  await expect(page.locator("h1")).toHaveText("Una nueva portada");
  await expect(page.locator("html")).toHaveAttribute("data-modo", "oscuro");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(9, 28, 25)",
  );
  await expect(page.locator("h1")).toHaveCSS("font-family", /Georgia/);
  await expect(page.locator(".copy .cta")).toHaveCSS(
    "background-color",
    "rgb(130, 219, 181)",
  );
  await page.goto("/admin");
  await click("Propiedades");
  const ficha = page.locator("article").filter({ hasText: "Casa de prueba" });
  await ficha.getByText("Publicar").click();
  await expect(ficha.getByText("Archivar")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await click("Ajustes");
  await fill("WhatsApp", "525500000000");
  await click("Guardar número");
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  const [p] = await (await request.get("/api/propiedades")).json();
  expect(p.titulo).toBe("Casa de prueba");
  const path = "/propiedades/" + p.id;
  expect(await (await request.get(path)).text()).toContain(
    "Con patio y jardín",
  );
  await page.goto("/");
  await page.locator(".avanzados summary").click();
  await page.getByLabel("Superficie mínima").fill("123");
  await page.getByLabel("Superficie máxima").fill("123");
  await expect(page.locator("article")).toHaveCount(1);
  await page.goto(path);
  await expect(
    page.getByRole("link", { name: "Consultar por WhatsApp" }),
  ).toHaveAttribute("href", /^https:\/\/wa.me\/525500000000/);
  await expect(page).toHaveURL(
    new RegExp("/venta/casa-de-prueba-" + p.id + "$"),
  );
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    page.url(),
  );
  expect(await (await request.get("/sitemap.xml")).text()).toContain(
    page.url(),
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    new URL("/api/fotos/" + p.fotos[0], page.url()).href,
  );
  const datos = JSON.parse(
    await page.locator('script[type="application/ld+json"]').textContent(),
  );
  expect(datos.offers.price).toBe(2400000);
  expect(datos.mainEntity.floorSize.value).toBe(123);
  expect(await (await request.get("/robots.txt")).text()).toContain(
    "/sitemap.xml",
  );
  const peticion = async (path, data) =>
    page.request.post("/api/admin/" + path, {
      headers: { "X-Panel": "1" },
      data,
    });
  expect((await peticion("importar", [p, { ...p, precio: -1 }])).status()).toBe(
    400,
  );
  const originales = await (
    await page.request.get("/api/admin/propiedades")
  ).json();
  expect(originales).toHaveLength(14);
  expect(
    (
      await page.request.put("/api/admin/propiedades/" + p.id + "/orden", {
        headers: { "X-Panel": "1" },
        data: { fotos: [p.fotos[0], p.fotos[0]] },
      })
    ).status(),
  ).toBe(400);
  await click("Ampliar foto");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(page.locator(".galeria")).toHaveAttribute(
    "src",
    "/api/fotos/" + p.fotos[1],
  );
  await expect(page.getByText(/Google Maps/)).toBeVisible();
  await request.post("/api/consultas", {
    data: {
      id: p.id,
      nombre: "Prueba",
      correo: "prueba@example.org",
      mensaje: "Me interesa",
    },
  });
  await page.goto("/admin");
  await expect(page.locator(".kpis")).toContainText("Contactos");
  const resumen = await (
    await page.request.get("/api/admin/resumen?dias=30")
  ).json();
  expect(resumen.serie).toHaveLength(30);
  expect(resumen.contactos).toBe(1);
  expect(resumen.ranking.find((i) => i.id === p.id).vistas).toBeGreaterThan(0);
  await click("Propiedades");
  await ficha.getByText("Archivar").click();
  await expect(ficha.getByText("Publicar")).toBeVisible();
  expect((await request.get(path)).status()).toBe(404);
  expect(await (await request.get("/sitemap.xml")).text()).not.toContain(
    "casa-de-prueba-",
  );
  await page.getByText("Importar y exportar Excel").click();
  const descarga = page.waitForEvent("download", { timeout: 6000 });
  await click("Exportar Excel");
  const archivoExcel = await (await descarga).path();
  await page.getByLabel("Importar .xlsx").setInputFiles(archivoExcel);
  await click("Crear borradores");
  await expect(page.getByText("Borradores importados.")).toBeVisible();
  expect((await (await request.get("/api/propiedades")).json()).length).toBe(
    13,
  );
  expect((await request.get("/api/fotos/" + p.fotos[0])).status()).toBe(404);
  await click("Ajustes");
  await fill("Usuario", "asesor");
  await fill("Contraseña", pass);
  await click("Crear asesor");
  await expect(page.getByText("Cuenta creada.")).toBeVisible();
  await click("Cerrar sesión");
  await expect(page.getByText("Iniciar sesión")).toBeVisible();
  await fill("Usuario", "asesor");
  await fill("Contraseña", pass);
  await click("Entrar");
  const lead = page.locator("form").filter({ hasText: "Casa de prueba" });
  await lead.locator("select").selectOption("Visita");
  await lead.getByText("Guardar seguimiento").click();
  await expect(page.getByText("Cambios guardados.")).toBeVisible();
  await page.reload();
  await expect(lead.locator("select")).toHaveValue("Visita");
  expect((await page.request.get("/api/admin/propiedades")).status()).toBe(403);
  expect(
    (
      await page.request.put("/api/admin/sitio", {
        headers: { "X-Panel": "1" },
        data: {},
      })
    ).status(),
  ).toBe(403);
  expect((await request.get("/api/admin/consultas")).status()).toBe(401);
});

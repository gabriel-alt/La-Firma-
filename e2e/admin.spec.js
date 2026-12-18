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
  await click("Nueva propiedad");
  await fill("Título", "Casa de prueba");
  await fill("Precio", "2400000");
  await fill("Descripción", "Con patio");
  await fill("Ubicación", "Veracruz");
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
  await click("← Volver al inventario");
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
  await page.goto(path);
  await expect(page.getByText("Consultar por WhatsApp")).toHaveAttribute(
    "href",
    /^https:\/\/wa.me\/525500000000/,
  );
  await click("Siguiente");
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
  await ficha.getByText("Archivar").click();
  await expect(ficha.getByText("Publicar")).toBeVisible();
  expect((await request.get(path)).status()).toBe(404);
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
  expect((await request.get("/api/admin/consultas")).status()).toBe(401);
});

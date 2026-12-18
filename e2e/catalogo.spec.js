import { test, expect } from "@playwright/test";
for (const width of [360, 768, 1440]) {
  test("Catálogo a " + width + "px", async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const cards = page.locator("article");
    await expect(cards).toHaveCount(13);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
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
    await page.locator("h3 button").click();
    await page.getByLabel("Nombre completo").fill("Prueba");
    await page.getByLabel("Correo").fill("test@example.org");
    await page.getByLabel("Mensaje").fill("Detalles");
    await page.getByText("Guardar consulta").click();
    await expect(page.getByText("Consulta guardada localmente.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
}

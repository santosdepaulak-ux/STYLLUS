import { expect, test } from "@playwright/test";

test("admin agenda, catálogo e busca sem acento", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("Telefone ou usuário").fill("admin");
  await page.getByLabel("PIN").fill("0000");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page).toHaveURL(/\/admin\/pedidos/);
  await expect(page.getByRole("heading", { name: "Pedidos" })).toBeVisible();
  await page.getByRole("link", { name: "Agenda", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Agenda" })).toBeVisible();
  await expect(page.getByRole("button", { name: /08:00/ })).toBeVisible();
  await expect(page.getByRole("button", { name: /20:00/ })).toBeVisible();

  const occupied = page.getByRole("button").filter({ hasText: /Cliente|Cabelo/ }).first();
  if (await occupied.count()) {
    await occupied.click();
    await expect(page.getByRole("dialog", { name: "Detalhes do agendamento" })).toBeVisible();
    await page.getByRole("button", { name: "Fechar" }).click();
  }

  await page.getByRole("link", { name: "Catálogo", exact: true }).click();
  await page.getByLabel("Buscar corte").fill("degrade");
  await expect(page.getByRole("heading", { name: "Crespo com Degradê" })).toBeVisible();
});

test("perfil em tela de celular", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/entrar");
  await page.getByLabel("Telefone ou usuário").fill("admin");
  await page.getByLabel("PIN").fill("0000");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.getByRole("navigation", { name: "Navegação inferior" })).toBeVisible();
});

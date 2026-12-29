import { expect, test } from "@playwright/test";

test("cliente se cadastra e agenda um horário", async ({ page, browser }) => {
  const suffix = String(Date.now()).slice(-8);
  const phone = `(44) 9${suffix.slice(0, 4)}-${suffix.slice(4)}`;

  await page.goto("/demo/cadastro");
  await page.getByLabel("Nome").fill("Cliente E2E");
  await page.getByLabel("Telefone").fill(phone);
  await page.getByLabel("PIN", { exact: true }).fill("4321");
  await page.getByLabel("Confirmar PIN").fill("4321");
  await page.getByRole("button", { name: "Cadastrar e entrar" }).click();
  await expect(page).toHaveURL(/\/perfil/);

  await page.getByRole("link", { name: "Agendar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Agendar" })).toBeVisible();

  const dayButton = page.locator("button:not([disabled])").filter({ hasText: /vagas/ }).first();
  await dayButton.click();
  await expect(page.getByText("13 horários")).toBeVisible();

  const freeSlot = page.locator("button:not([disabled])").filter({ hasText: /^\d{2}:\d{2}$/ }).first();
  await freeSlot.click();
  await expect(page.getByText("Escolha o serviço.")).toBeVisible();
  await expect(page.getByText("Duração: 1 hora").first()).toBeVisible();
  await expect(page.getByText("R$ 35,00")).toBeVisible();
  await expect(page.getByText("R$ 50,00")).toBeVisible();

  await page.getByRole("button", { name: /Cabelo \+ Barba \+ Sobrancelha/ }).click();
  await page.getByRole("button", { name: "Confirmar agendamento" }).click();
  await expect(page.getByRole("heading", { name: "Pedido enviado" })).toBeVisible();

  await page.getByRole("link", { name: "Voltar ao início" }).click();
  await expect(page.getByText("PEDIDO AGUARDANDO")).toBeVisible();

  const adminContext = await browser.newContext();
  const admin = await adminContext.newPage();
  await admin.goto("/demo/entrar");
  await admin.getByLabel("Telefone ou usuário").fill("admin");
  await admin.getByLabel("PIN").fill("0000");
  await admin.getByRole("button", { name: "Entrar" }).click();
  await expect(admin).toHaveURL(/\/admin\/agenda/);
  await admin.goto("/demo/admin/pedidos");
  await admin.getByRole("button", { name: "Aceitar" }).first().click();
  await expect(admin.getByText("Pedido aceito.")).toBeVisible();

  await page.goto("/demo/perfil");
  await expect(page.getByText("PRÓXIMO AGENDAMENTO")).toBeVisible();
  await adminContext.close();
});

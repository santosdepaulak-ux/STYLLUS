import { expect, test } from "@playwright/test";

function nextOpenISO(): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 2);
  while (date.getUTCDay() === 0) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

async function register(page: import("@playwright/test").Page, name: string, phone: string) {
  await page.goto("/demo/cadastro");
  await page.getByLabel("Nome").fill(name);
  await page.getByLabel("Telefone").fill(phone);
  await page.getByLabel("PIN", { exact: true }).fill("2468");
  await page.getByLabel("Confirmar PIN").fill("2468");
  await page.getByRole("button", { name: "Cadastrar e entrar" }).click();
  await expect(page).toHaveURL(/\/perfil/);
}

test("dois clientes não reservam o mesmo horário e o cancelamento libera a vaga", async ({ browser }) => {
  const stamp = String(Date.now()).slice(-8);
  const phoneA = `(44) 91${stamp.slice(0, 3)}-${stamp.slice(3, 7)}`;
  const phoneB = `(44) 92${stamp.slice(0, 3)}-${stamp.slice(3, 7)}`;
  const dateISO = nextOpenISO();

  const contextA = await browser.newContext();
  const pageA = await contextA.newPage();
  await register(pageA, "Cliente A", phoneA);

  const services = await pageA.request.get("/agendar");
  expect(services.ok()).toBeTruthy();

  const chosenService = await serviceId(pageA);
  let startMin = 480;
  let first = await pageA.request.post("/api/appointments", {
    data: { serviceId: chosenService, dateISO, startMin },
  });
  while (!first.ok() && startMin < 1200) {
    startMin += 60;
    first = await pageA.request.post("/api/appointments", {
      data: { serviceId: chosenService, dateISO, startMin },
    });
  }
  expect(first.ok()).toBeTruthy();

  const contextB = await browser.newContext();
  const pageB = await contextB.newPage();
  await register(pageB, "Cliente B", phoneB);
  const second = await pageB.request.post("/api/appointments", {
    data: { serviceId: await serviceId(pageB), dateISO, startMin },
  });
  expect(second.status()).toBe(409);
  const body = (await second.json()) as { error: string };
  expect(body.error).toContain("reservado");

  await pageA.goto("/demo/perfil");
  await expect(pageA.getByText("PEDIDO AGUARDANDO")).toBeVisible();
  await pageA.getByRole("button", { name: "Cancelar" }).click();
  await pageA.getByRole("button", { name: "Confirmar cancelamento" }).click();
  await expect(pageA.getByText("Você não tem horário marcado.")).toBeVisible();

  const retry = await pageB.request.post("/api/appointments", {
    data: { serviceId: await serviceId(pageB), dateISO, startMin },
  });
  expect(retry.ok()).toBeTruthy();

  await contextA.close();
  await contextB.close();
});

async function serviceId(page: import("@playwright/test").Page): Promise<string> {
  const response = await page.request.get("/api/services");
  const payload = (await response.json()) as { data: { id: string }[] };
  return payload.data[0].id;
}

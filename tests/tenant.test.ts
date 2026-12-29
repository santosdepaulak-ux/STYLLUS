import "dotenv/config";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { platformDb, prisma } from "../lib/prisma";
import { getSettings } from "../lib/settings";
import { isValidShopSlug, normalizeShopSlug, splitShopPath, withShop } from "../lib/shop-path";
import { createShop } from "../lib/shop-registry";
import { extendAccess, shopAccess } from "../lib/tenant";
import { runInShop } from "../lib/tenant-context";

describe("shop links", () => {
  it("normalizes and reserves system paths", () => {
    expect(normalizeShopSlug("Barbearia do João!")).toBe("barbearia-do-joao");
    expect(isValidShopSlug("barbearia-do-joao")).toBe(true);
    expect(isValidShopSlug("admin")).toBe(false);
    expect(isValidShopSlug("ab")).toBe(false);
  });

  it("keeps navigation inside the barbershop", () => {
    expect(splitShopPath("/joao/admin/agenda")).toEqual({ slug: "joao", path: "/admin/agenda" });
    expect(splitShopPath("/joao")).toEqual({ slug: "joao", path: "/" });
    expect(splitShopPath("/admin/agenda")).toBeNull();
    expect(withShop("joao", "/")).toBe("/joao");
    expect(withShop("joao", "/perfil")).toBe("/joao/perfil");
    expect(withShop("joao", "/joao/perfil")).toBe("/joao/perfil");
    expect(withShop("joao", "https://wa.me/1")).toBe("https://wa.me/1");
  });

  it("blocks access after the paid period", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    expect(shopAccess({ status: "ACTIVE", accessUntil: null }, now)).toBe("active");
    expect(shopAccess({ status: "TRIAL", accessUntil: new Date("2026-11-30T00:00:00Z") }, now)).toBe("expired");
    expect(extendAccess(new Date("2026-12-10T12:00:00Z"), now).toISOString()).toBe("2027-01-09T12:00:00.000Z");
  });
});

describe("shop data isolation", () => {
  let a = "";
  let b = "";

  beforeAll(async () => {
    const base = { ownerName: "Dono", ownerPhone: "5544991112222", pin: "1234" };
    a = (await createShop({ ...base, slug: `teste-a-${Date.now()}`, name: "Teste A" })).id;
    b = (await createShop({ ...base, slug: `teste-b-${Date.now()}`, name: "Teste B" })).id;
  });

  afterAll(async () => {
    const where = { shopId: { in: [a, b] } };
    await platformDb.dayOff.deleteMany({ where });
    await platformDb.expense.deleteMany({ where });
    await platformDb.haircut.deleteMany({ where });
    await platformDb.service.deleteMany({ where });
    await platformDb.setting.deleteMany({ where });
    await platformDb.user.deleteMany({ where });
    await platformDb.shop.deleteMany({ where: { id: { in: [a, b] } } });
    await prisma.$disconnect();
  });

  it("never exposes or changes another barbershop's records", async () => {
    const expense = await runInShop(a, () => prisma.expense.create({ data: { description: "Aluguel", amountCents: 1000, date: new Date() } }));
    expect(expense.shopId).toBe(a);
    await runInShop(b, async () => {
      expect(await prisma.expense.findUnique({ where: { id: expense.id } })).toBeNull();
      expect(await prisma.expense.count()).toBe(0);
      expect((await prisma.expense.updateMany({ where: { id: expense.id }, data: { amountCents: 1 } })).count).toBe(0);
      await expect(prisma.expense.delete({ where: { id: expense.id } })).rejects.toThrow();
      const viaTransaction = await prisma.$transaction(async (tx) => tx.user.findMany());
      expect(viaTransaction.every((user) => user.shopId === b)).toBe(true);
    });
  });

  it("keeps settings and days off separate", async () => {
    await runInShop(a, () => prisma.setting.update({ where: { id: 1 }, data: { openMin: 600 } }));
    expect((await runInShop(a, getSettings)).openMin).toBe(600);
    expect((await runInShop(b, getSettings)).openMin).toBe(480);
    const date = new Date("2027-03-01T00:00:00Z");
    await runInShop(a, () => prisma.dayOff.create({ data: { date } }));
    await runInShop(b, () => prisma.dayOff.create({ data: { date } }));
    expect(await runInShop(b, () => prisma.dayOff.count())).toBe(1);
  });
});

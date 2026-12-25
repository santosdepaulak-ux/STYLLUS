import { prisma } from "@/lib/prisma";

export type ShopSettings = {
  openMin: number;
  closeMin: number;
  slotMin: number;
  closedWeekdays: string;
  cancelCutoffMin: number;
};

const DEFAULTS: ShopSettings = {
  openMin: 480,
  closeMin: 1260,
  slotMin: 60,
  closedWeekdays: "0",
  cancelCutoffMin: 120,
};

export async function getSettings(): Promise<ShopSettings> {
  const row = await prisma.setting.findUnique({ where: { id: 1 } });
  if (!row) return DEFAULTS;
  return {
    openMin: row.openMin,
    closeMin: row.closeMin,
    slotMin: row.slotMin,
    closedWeekdays: row.closedWeekdays,
    cancelCutoffMin: row.cancelCutoffMin,
  };
}

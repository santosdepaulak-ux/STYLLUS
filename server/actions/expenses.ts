"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { dateOnly } from "@/lib/datetime";
import { EXPENSE_CATEGORIES } from "@/lib/expense-categories";
import { parseBRLToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import type { ActionResult } from "@/lib/utils";

const expenseSchema = z.object({
  description: z.string().trim().min(2, "Descreva a despesa.").max(120),
  category: z.string().trim().min(1).max(40),
  amount: z.string().trim().min(1, "Informe o valor."),
  dateISO: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Informe a data."),
});

export async function addExpenseAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const parsed = expenseSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  const amountCents = parseBRLToCents(parsed.data.amount);
  if (amountCents === null || amountCents <= 0) return { ok: false, error: "Informe um valor válido, como 150,00." };

  await prisma.expense.create({
    data: {
      description: parsed.data.description,
      category: EXPENSE_CATEGORIES.includes(parsed.data.category) ? parsed.data.category : "Outros",
      amountCents,
      date: dateOnly(parsed.data.dateISO),
    },
  });
  revalidatePath("/admin/financas");
  return { ok: true, data: undefined };
}

export async function deleteExpenseAction(expenseId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  await prisma.expense.deleteMany({ where: { id: expenseId } });
  revalidatePath("/admin/financas");
  return { ok: true, data: undefined };
}

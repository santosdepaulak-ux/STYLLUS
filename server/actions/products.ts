"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { parseBRLToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { saveHaircutImage } from "@/lib/upload";
import type { ActionResult } from "@/lib/utils";

const productSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Informe o nome do produto.").max(80),
  description: z.string().trim().min(4, "Informe a descrição.").max(280),
  price: z.string().trim().min(1, "Informe o valor."),
  stock: z.coerce.number().int("Informe o estoque.").min(0, "O estoque não pode ser negativo.").max(9999),
});

function revalidateShop() {
  revalidatePath("/admin/loja");
  revalidatePath("/loja");
}

export async function saveProductAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };

  const parsed = productSchema.safeParse({
    id: String(formData.get("id") ?? "") || undefined,
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    price: String(formData.get("price") ?? ""),
    stock: String(formData.get("stock") ?? ""),
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const priceCents = parseBRLToCents(parsed.data.price);
  if (priceCents === null) return { ok: false, error: "Informe um valor válido, como 35,00." };

  const current = parsed.data.id
    ? await prisma.product.findUnique({ where: { id: parsed.data.id } })
    : null;
  if (parsed.data.id && !current) return { ok: false, error: "Produto não encontrado." };

  let imageUrl = current?.imageUrl ?? "";
  const file = formData.get("image");
  if (file instanceof File && file.size > 0) {
    const uploaded = await saveHaircutImage(file);
    if (!uploaded.ok) return uploaded;
    imageUrl = uploaded.data;
  }
  if (!imageUrl) return { ok: false, error: "Escolha uma foto do produto." };

  if (current) {
    await prisma.product.update({
      where: { id: current.id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        priceCents,
        stock: parsed.data.stock,
        imageUrl,
      },
    });
  } else {
    await prisma.product.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        priceCents,
        stock: parsed.data.stock,
        imageUrl,
        active: true,
      },
    });
  }

  revalidateShop();
  return { ok: true, data: undefined };
}

export async function toggleProductAction(productId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const parsed = z.string().min(1).safeParse(productId);
  if (!parsed.success) return { ok: false, error: "Produto inválido." };

  const current = await prisma.product.findUnique({ where: { id: parsed.data } });
  if (!current) return { ok: false, error: "Produto não encontrado." };

  await prisma.product.update({
    where: { id: current.id },
    data: { active: !current.active },
  });
  revalidateShop();
  return { ok: true, data: undefined };
}

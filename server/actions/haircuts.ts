"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/session";
import type { ActionResult } from "@/lib/utils";
import { saveHaircutImage } from "@/lib/upload";

const haircutSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Informe o nome do corte.").max(80),
  hairType: z.enum(["CRESPO", "LISO", "ONDULADO", "CACHEADO"]),
  size: z.enum(["PEQUENO", "MEDIO", "GRANDE"]),
  description: z.string().trim().min(4, "Informe uma descrição.").max(280),
  tags: z.string().trim().max(180),
  imageUrl: z.string().trim().optional(),
  active: z.boolean().optional(),
});

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function preferHaircutAction(haircutId: string): Promise<ActionResult<{ note: string; name: string }>> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Faça login para continuar." };

  const haircut = await prisma.haircut.findFirst({
    where: { id: haircutId, active: true },
  });
  if (!haircut) return { ok: false, error: "Corte não encontrado." };

  await prisma.user.update({
    where: { id: user.id },
    data: { preferredHaircutId: haircut.id },
  });

  return {
    ok: true,
    data: { note: `Quero o corte: ${haircut.name}`, name: haircut.name },
  };
}

export async function saveHaircutAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };

  const parsed = haircutSchema.safeParse({
    id: String(formData.get("id") ?? "") || undefined,
    name: String(formData.get("name") ?? ""),
    hairType: String(formData.get("hairType") ?? ""),
    size: String(formData.get("size") ?? ""),
    description: String(formData.get("description") ?? ""),
    tags: String(formData.get("tags") ?? ""),
    imageUrl: String(formData.get("imageUrl") ?? ""),
    active: formData.get("active") !== "false",
  });
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const file = formData.get("image");
  let imageUrl = parsed.data.imageUrl?.trim() ?? "";
  if (file instanceof File && file.size > 0) {
    const uploaded = await saveHaircutImage(file);
    if (!uploaded.ok) return uploaded;
    imageUrl = uploaded.data;
  }

  if (!imageUrl) {
    return { ok: false, error: "Envie uma foto ou informe uma URL de imagem." };
  }
  if (!imageUrl.startsWith("/") && !imageUrl.startsWith("https://")) {
    return { ok: false, error: "A URL da imagem deve começar com https://." };
  }

  const slugBase = slugify(parsed.data.name) || "corte";
  const fallbackUrl = "/haircuts/placeholder.svg";

  if (parsed.data.id) {
    const current = await prisma.haircut.findUnique({ where: { id: parsed.data.id } });
    if (!current) return { ok: false, error: "Corte não encontrado." };
    const updated = await prisma.haircut.update({
      where: { id: parsed.data.id },
      data: {
        name: parsed.data.name,
        hairType: parsed.data.hairType,
        size: parsed.data.size,
        description: parsed.data.description,
        tags: parsed.data.tags,
        imageUrl,
        active: parsed.data.active ?? current.active,
      },
    });
    revalidatePath("/admin/cortes");
    revalidatePath("/cortes");
    return { ok: true, data: { id: updated.id } };
  }

  let slug = slugBase;
  let suffix = 2;
  while (await prisma.haircut.findUnique({ where: { slug } })) {
    slug = `${slugBase}-${suffix}`;
    suffix += 1;
  }

  const maxOrder = await prisma.haircut.aggregate({ _max: { sortOrder: true } });
  const created = await prisma.haircut.create({
    data: {
      name: parsed.data.name,
      slug,
      hairType: parsed.data.hairType,
      size: parsed.data.size,
      description: parsed.data.description,
      tags: parsed.data.tags,
      imageUrl,
      fallbackUrl,
      active: true,
      sortOrder: (maxOrder._max.sortOrder ?? 0) + 1,
    },
  });

  revalidatePath("/admin/cortes");
  revalidatePath("/cortes");
  return { ok: true, data: { id: created.id } };
}

export async function toggleHaircutAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const haircut = await prisma.haircut.findUnique({ where: { id } });
  if (!haircut) return { ok: false, error: "Corte não encontrado." };
  await prisma.haircut.update({
    where: { id },
    data: { active: !haircut.active },
  });
  revalidatePath("/admin/cortes");
  revalidatePath("/cortes");
  return { ok: true, data: undefined };
}

export async function deleteHaircutAction(id: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const haircut = await prisma.haircut.findUnique({ where: { id } });
  if (!haircut) return { ok: false, error: "Corte não encontrado." };

  await prisma.user.updateMany({
    where: { preferredHaircutId: id },
    data: { preferredHaircutId: null },
  });
  await prisma.haircut.delete({ where: { id } });
  revalidatePath("/admin/cortes");
  revalidatePath("/cortes");
  return { ok: true, data: undefined };
}

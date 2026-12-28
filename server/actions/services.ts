"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { parseBRLToCents } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { SERVICE_ICONS } from "@/lib/service-icons";
import { requireAdmin } from "@/lib/session";
import type { ActionResult } from "@/lib/utils";

const serviceSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Informe o nome do serviço.").max(80),
  description: z.string().trim().min(4, "Informe a descrição.").max(280),
  price: z.string().trim().min(1, "Informe o valor."),
  durationMin: z.coerce.number().int("Informe a duração em minutos.").min(15, "A duração mínima é 15 minutos.").max(240, "A duração máxima é 240 minutos."),
  active: z.boolean().optional(),
  icon: z.enum(["", ...SERVICE_ICONS.map((icon) => icon.id)] as [string, ...string[]]).optional(),
});

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function uniqueSlug(name: string, ignoreId?: string) {
  const base = slugify(name) || "servico";
  let slug = base;
  let suffix = 2;
  while (true) {
    const existing = await prisma.service.findUnique({ where: { slug } });
    if (!existing || existing.id === ignoreId) return slug;
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
}

function revalidateServices() {
  revalidatePath("/admin/servicos");
  revalidatePath("/admin/agenda");
  revalidatePath("/agendar");
  revalidatePath("/informacoes");
}

export async function saveServiceAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };

  const parsed = serviceSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const priceCents = parseBRLToCents(parsed.data.price);
  if (priceCents === null) return { ok: false, error: "Informe um valor válido, como 35,00." };

  if (parsed.data.id) {
    const current = await prisma.service.findUnique({ where: { id: parsed.data.id } });
    if (!current) return { ok: false, error: "Serviço não encontrado." };
    await prisma.service.update({
      where: { id: current.id },
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        priceCents,
        durationMin: parsed.data.durationMin,
        active: parsed.data.active ?? current.active,
        icon: parsed.data.icon ?? current.icon,
      },
    });
  } else {
    const last = await prisma.service.aggregate({ _max: { sortOrder: true } });
    await prisma.service.create({
      data: {
        name: parsed.data.name,
        slug: await uniqueSlug(parsed.data.name),
        description: parsed.data.description,
        priceCents,
        durationMin: parsed.data.durationMin,
        icon: parsed.data.icon ?? "",
        active: true,
        sortOrder: (last._max.sortOrder ?? 0) + 1,
      },
    });
  }

  revalidateServices();
  return { ok: true, data: undefined };
}

export async function toggleServiceAction(serviceId: string): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const parsed = z.string().min(1).safeParse(serviceId);
  if (!parsed.success) return { ok: false, error: "Serviço inválido." };

  const current = await prisma.service.findUnique({ where: { id: parsed.data } });
  if (!current) return { ok: false, error: "Serviço não encontrado." };

  await prisma.service.update({
    where: { id: current.id },
    data: { active: !current.active },
  });
  revalidateServices();
  return { ok: true, data: undefined };
}

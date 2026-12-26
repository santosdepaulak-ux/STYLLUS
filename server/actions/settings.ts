"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import type { ActionResult } from "@/lib/utils";

const settingsSchema = z.object({
  systemMode: z.enum(["COMPLEX", "SIMPLE", "CUSTOM"]),
  featureServices: z.boolean(),
  featureCatalog: z.boolean(),
  featureProfile: z.boolean(),
  featureRequests: z.boolean(),
  featureShop: z.boolean(),
  pixKey: z.string().trim().max(140, "A chave Pix deve ter no máximo 140 caracteres."),
});

export async function saveSystemSettingsAction(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };

  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Configuração inválida." };

  await prisma.setting.upsert({
    where: { id: 1 },
    update: parsed.data,
    create: { id: 1, ...parsed.data },
  });

  revalidatePath("/", "layout");
  revalidatePath("/admin/configuracoes");
  revalidatePath("/agendar");
  revalidatePath("/cortes");
  revalidatePath("/loja");
  revalidatePath("/perfil");
  return { ok: true, data: undefined };
}

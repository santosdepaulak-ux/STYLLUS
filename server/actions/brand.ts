"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isReadablePrimary, isVisibleAccent } from "@/lib/brand-colors";
import { platformDb } from "@/lib/prisma";
import { requireAdmin } from "@/lib/session";
import { isHexColor } from "@/lib/shop-path";
import { saveHaircutImage } from "@/lib/upload";
import type { ActionResult } from "@/lib/utils";

const brandSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome da barbearia.").max(40, "Use um nome com até 40 letras."),
  brandColor: z.string().toLowerCase().refine(isHexColor, "Escolha uma cor primária válida.").refine(isReadablePrimary, "A cor primária está clara demais. Escolha um tom mais escuro."),
  accentColor: z.string().toLowerCase().refine(isHexColor, "Escolha uma cor secundária válida.").refine(isVisibleAccent, "A cor secundária está clara demais. Escolha um tom mais escuro."),
});

export async function saveBrandAction(formData: FormData): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const parsed = brandSchema.safeParse({
    name: String(formData.get("name") ?? ""),
    brandColor: String(formData.get("brandColor") ?? ""),
    accentColor: String(formData.get("accentColor") ?? ""),
  });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Dados inválidos." };

  const shop = await platformDb.shop.findUnique({ where: { id: admin.shopId } });
  if (!shop) return { ok: false, error: "Barbearia não encontrada." };

  let logoUrl = formData.get("removeLogo") === "1" ? "" : shop.logoUrl;
  const file = formData.get("logo");
  if (file instanceof File && file.size > 0) {
    if (file.size > 900 * 1024) return { ok: false, error: "A logo deve ter no máximo 900 KB." };
    const uploaded = await saveHaircutImage(file);
    if (!uploaded.ok) return uploaded;
    logoUrl = uploaded.data.startsWith("/api/media/") ? uploaded.data.replace("/api/media/", "/api/logo/") : uploaded.data;
  }

  await platformDb.shop.update({ where: { id: shop.id }, data: { ...parsed.data, logoUrl } });
  if (shop.logoUrl.startsWith("/api/logo/") && shop.logoUrl !== logoUrl) {
    await platformDb.mediaFile.deleteMany({ where: { id: shop.logoUrl.slice("/api/logo/".length), shopId: shop.id } });
  }
  revalidatePath("/", "layout");
  return { ok: true, data: undefined };
}

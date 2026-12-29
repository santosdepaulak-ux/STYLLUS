"use server";

import { shopPath } from "@/lib/tenant";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getFeatures } from "@/lib/features";
import { formatBRL } from "@/lib/money";
import { notifyAdmins } from "@/lib/notifications";
import { whatsappHref } from "@/lib/phone";
import { prisma } from "@/lib/prisma";
import { requireAdmin, requireUser } from "@/lib/session";
import { getShopWhatsapp } from "@/lib/shop-contact";
import { cardPurchaseMessage, pixPaidMessage } from "@/lib/shop-message";
import type { ActionResult } from "@/lib/utils";

const buySchema = z.object({
  productId: z.string().min(1),
  method: z.enum(["CARD", "PIX"]),
});

function revalidateOrders() {
  revalidatePath("/loja");
  revalidatePath("/admin/loja");
  revalidatePath("/admin/financas");
}

export async function buyProductAction(formData: FormData) {
  const user = await requireUser();
  if (!user) redirect(await shopPath("/entrar"));
  const parsed = buySchema.safeParse({
    productId: formData.get("productId"),
    method: formData.get("method"),
  });
  if (!parsed.success) redirect(await shopPath("/loja"));

  const features = await getFeatures();
  if (!features.shop) redirect(await shopPath("/loja"));

  const product = await prisma.product.findFirst({ where: { id: parsed.data.productId, active: true } });
  if (!product) redirect(await shopPath("/loja"));

  const reserved = await prisma.product.updateMany({
    where: { id: product.id, stock: { gt: 0 } },
    data: { stock: { decrement: 1 } },
  });
  if (reserved.count === 0) redirect(await shopPath(`/loja?esgotado=${product.id}`));

  await prisma.shopOrder.create({
    data: {
      userId: user.id,
      productId: product.id,
      productName: product.name,
      priceCents: product.priceCents,
      paymentMethod: parsed.data.method,
      status: "PENDING",
    },
  });
  await notifyAdmins(
    "Nova compra na loja",
    `${user.name} comprou ${product.name} (${formatBRL(product.priceCents)}) no ${parsed.data.method === "PIX" ? "Pix" : "cartão"}.`,
    "/admin/loja",
  );
  revalidateOrders();

  const message = parsed.data.method === "PIX" ? pixPaidMessage(product.name) : cardPurchaseMessage(product.name);
  redirect(await shopPath(whatsappHref(await getShopWhatsapp(), message)));
}

export async function updateOrderStatusAction(orderId: string, status: "PAID" | "CANCELED"): Promise<ActionResult> {
  const admin = await requireAdmin();
  if (!admin) return { ok: false, error: "Acesso restrito ao administrador." };
  const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Pedido não encontrado." };
  if (order.status !== "PENDING") return { ok: false, error: "Este pedido já foi respondido." };

  await prisma.shopOrder.update({
    where: { id: order.id },
    data: { status, paidAt: status === "PAID" ? new Date() : null },
  });
  if (status === "CANCELED" && order.productId) {
    await prisma.product.updateMany({
      where: { id: order.productId },
      data: { stock: { increment: 1 } },
    });
  }
  await prisma.notification.create({
    data: {
      userId: order.userId,
      title: status === "PAID" ? "Pagamento confirmado" : "Compra cancelada",
      body: status === "PAID"
        ? `O pagamento de ${order.productName} foi confirmado.`
        : `A compra de ${order.productName} foi cancelada.`,
      href: "/loja",
    },
  });
  revalidateOrders();
  return { ok: true, data: undefined };
}

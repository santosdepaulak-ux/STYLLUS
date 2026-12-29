import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { platformDb } from "@/lib/prisma";
import { findShopBySlug, shopIsOpen } from "@/lib/tenant";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse("Não autorizado", { status: 401 });
  const shop = await findShopBySlug(session.user.shopSlug);
  if (!shop || !shopIsOpen(shop)) return new NextResponse("Não autorizado", { status: 401 });
  const user = await platformDb.user.findFirst({ where: { id: session.user.id, shopId: shop.id }, select: { id: true } });
  if (!user) return new NextResponse("Não autorizado", { status: 401 });

  const { id } = await context.params;
  const media = await platformDb.mediaFile.findFirst({ where: { id, shopId: shop.id } });
  if (!media) return new NextResponse("Imagem não encontrada", { status: 404 });

  return new NextResponse(Buffer.from(media.bytes), {
    headers: {
      "Content-Type": media.mimeType,
      "Cache-Control": "private, max-age=86400",
    },
  });
}

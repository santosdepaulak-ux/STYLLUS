import { NextResponse } from "next/server";
import { platformDb } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const shop = await platformDb.shop.findFirst({ where: { logoUrl: `/api/logo/${id}` }, select: { id: true } });
  if (!shop) return new NextResponse("Imagem não encontrada", { status: 404 });
  const media = await platformDb.mediaFile.findFirst({ where: { id, shopId: shop.id } });
  if (!media) return new NextResponse("Imagem não encontrada", { status: 404 });

  return new NextResponse(Buffer.from(media.bytes), {
    headers: {
      "Content-Type": media.mimeType,
      "Cache-Control": "public, max-age=86400",
    },
  });
}

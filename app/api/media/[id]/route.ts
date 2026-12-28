import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const user = await requireUser();
  if (!user) return new NextResponse("Não autorizado", { status: 401 });

  const { id } = await context.params;
  const media = await prisma.mediaFile.findUnique({ where: { id } });
  if (!media) return new NextResponse("Imagem não encontrada", { status: 404 });

  return new NextResponse(Buffer.from(media.bytes), {
    headers: {
      "Content-Type": media.mimeType,
      "Cache-Control": "private, max-age=86400",
    },
  });
}

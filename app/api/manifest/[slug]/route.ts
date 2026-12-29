import { NextResponse } from "next/server";
import { findShopBySlug } from "@/lib/tenant";

export async function GET(_request: Request, context: { params: Promise<{ slug: string }> }) {
  const { slug } = await context.params;
  const shop = await findShopBySlug(slug);
  if (!shop) return NextResponse.json({ error: "Barbearia não encontrada" }, { status: 404 });
  const icons = shop.logoUrl
    ? [{ src: shop.logoUrl, sizes: "any", purpose: "any" }]
    : [
        { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any maskable" },
        { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any maskable" },
      ];
  return NextResponse.json(
    {
      name: shop.name,
      short_name: shop.name.slice(0, 24),
      description: `Agende seu horário na ${shop.name}.`,
      id: `/${shop.slug}`,
      start_url: `/${shop.slug}`,
      scope: `/${shop.slug}`,
      display: "standalone",
      background_color: "#ffffff",
      theme_color: "#0a0a0a",
      lang: "pt-BR",
      icons,
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}

import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter } from "next/font/google";
import { DEFAULT_ACCENT_COLOR } from "@/lib/brand-colors";
import { PwaRegister } from "@/components/pwa-register";
import { ShopProvider } from "@/components/tenant/shop-context";
import { ShopMissing, ShopUnavailable } from "@/components/tenant/shop-unavailable";
import { DEFAULT_BRAND_COLOR, isHexColor } from "@/lib/shop-path";
import { PLATFORM_NAME, requestShop, shopBrand, shopIsOpen } from "@/lib/tenant";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const bebas = Bebas_Neue({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-bebas",
});

export async function generateMetadata(): Promise<Metadata> {
  const { shop } = await requestShop();
  const name = shop?.name ?? PLATFORM_NAME;
  return {
    title: name,
    description: shop ? `Agende seu horário na ${name}.` : "Sistema de agenda e gestão para barbearias.",
    applicationName: name,
    manifest: shop ? `/api/manifest/${shop.slug}` : "/manifest.json",
    appleWebApp: {
      capable: true,
      title: name,
      statusBarStyle: "black-translucent",
    },
    icons: shop
      ? {
          icon: [{ url: "/favicon.ico", sizes: "any" }, shop.logoUrl || "/icons/icon-192.png"],
          apple: shop.logoUrl || "/icons/icon-192.png",
        }
      : {
          icon: [
            { url: "/brand/barberk/mark.svg", type: "image/svg+xml" },
            { url: "/brand/barberk/favicon-64.png", sizes: "64x64", type: "image/png" },
          ],
          apple: "/brand/barberk/apple-touch-icon.png",
        },
  };
}

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { slug, shop } = await requestShop();
  const color = shop && isHexColor(shop.brandColor) ? shop.brandColor : DEFAULT_BRAND_COLOR;
  const accent = shop && isHexColor(shop.accentColor) ? shop.accentColor : DEFAULT_ACCENT_COLOR;
  const style = { "--brand": color, "--color-blue": color, "--accent": accent } as React.CSSProperties;
  return (
    <html lang="pt-BR" style={style}>
      <body className={`${inter.variable} ${bebas.variable} antialiased`}>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__styllusInstallPrompt=e;});",
          }}
        />
        <ShopProvider shop={shop ? shopBrand(shop) : null}>
          {slug && !shop ? (
            <ShopMissing />
          ) : shop && !shopIsOpen(shop) ? (
            <ShopUnavailable name={shop.name} />
          ) : (
            children
          )}
        </ShopProvider>
        <PwaRegister />
      </body>
    </html>
  );
}

import type { Metadata, Viewport } from "next";
import { Bebas_Neue, Inter } from "next/font/google";
import { PwaRegister } from "@/components/pwa-register";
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

export const metadata: Metadata = {
  title: "STYLLUS BARBEARIA",
  description: "Agende seu horário na STYLLUS BARBEARIA.",
  applicationName: "STYLLUS BARBEARIA",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "STYLLUS",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: "/brand/logo.png",
    apple: "/icons/icon-192.png",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} ${bebas.variable} antialiased`}>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();window.__styllusInstallPrompt=e;});",
          }}
        />
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}

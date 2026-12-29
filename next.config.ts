import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Browsers only read the web app manifest when it is inside <head>.
  htmlLimitedBots: /.*/,
  serverExternalPackages: ["better-sqlite3", "@prisma/adapter-better-sqlite3"],
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
};

export default nextConfig;

import type { NextAuthConfig } from "next-auth";
import { DEFAULT_SHOP_SLUG } from "@/lib/shop-path";

export const authConfig = {
  trustHost: true,
  pages: {
    signIn: "/entrar",
  },
  providers: [],
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
        token.role = user.role;
        token.phone = user.phone;
        token.shopSlug = user.shopSlug;
        token.name = user.name;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role === "ADMIN" ? "ADMIN" : "CLIENT";
        session.user.shopSlug = typeof token.shopSlug === "string" ? token.shopSlug : DEFAULT_SHOP_SLUG;
        session.user.phone = typeof token.phone === "string" ? token.phone : "";
        session.user.name = typeof token.name === "string" ? token.name : session.user.name;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;

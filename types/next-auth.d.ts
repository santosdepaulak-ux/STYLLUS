import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface User {
    phone: string;
    role: "CLIENT" | "ADMIN";
    shopSlug: string;
  }

  interface Session {
    user: {
      id: string;
      phone: string;
      role: "CLIENT" | "ADMIN";
      shopSlug: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: "CLIENT" | "ADMIN";
    phone?: string;
    shopSlug?: string;
  }
}

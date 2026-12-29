import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { prisma, platformDb } from "@/lib/prisma";
import { normalizeAdminUsername } from "@/lib/login-id";
import { normalizePhone } from "@/lib/phone";
import { shopIsOpen } from "@/lib/tenant";
import { runInShop } from "@/lib/tenant-context";

const credentialsSchema = z.object({
  phone: z.string().min(1),
  pin: z.string().regex(/^\d{4}$/),
  shop: z.string().min(1),
});

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  secret: process.env.AUTH_SECRET,
  session: { strategy: "jwt" },
  providers: [
    Credentials({
      name: "Telefone e PIN",
      credentials: {
        phone: { label: "Telefone", type: "text" },
        pin: { label: "PIN", type: "password" },
        shop: { label: "Barbearia", type: "text" },
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const username = normalizeAdminUsername(parsed.data.phone);
        const phone = username ? null : normalizePhone(parsed.data.phone);
        if (!username && !phone) return null;

        const shop = await platformDb.shop.findUnique({ where: { slug: parsed.data.shop } });
        if (!shop || !shopIsOpen(shop)) return null;
        const user = await runInShop(shop.id, () =>
          username
            ? prisma.user.findFirst({ where: { username } })
            : prisma.user.findFirst({ where: { phone: phone ?? "" } }),
        );
        if (!user) return null;
        if (username && user.role !== "ADMIN") return null;
        const valid = await bcrypt.compare(parsed.data.pin, user.pinHash);
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role,
          shopSlug: shop.slug,
        };
      },
    }),
  ],
});

import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { normalizePhone } from "@/lib/phone";

const credentialsSchema = z.object({
  phone: z.string().min(8),
  pin: z.string().regex(/^\d{4}$/),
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
      },
      async authorize(raw) {
        const parsed = credentialsSchema.safeParse(raw);
        if (!parsed.success) return null;
        const phone = normalizePhone(parsed.data.phone);
        if (!phone) return null;

        const user = await prisma.user.findUnique({ where: { phone } });
        if (!user) return null;
        const valid = await bcrypt.compare(parsed.data.pin, user.pinHash);
        if (!valid) return null;

        return {
          id: user.id,
          name: user.name,
          phone: user.phone,
          role: user.role,
        };
      },
    }),
  ],
});

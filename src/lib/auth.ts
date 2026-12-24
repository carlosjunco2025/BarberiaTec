import { centralFactor, quota } from "@/server/guard";
import { version } from "@/server/access";
import { Role } from "@prisma/client";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(6).max(256),
  otp: z.string().max(8).optional(),
});

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        otp: { label: "Código de acceso", type: "text" },
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (
          !parsed.success ||
          !(await quota("login:" + parsed.data.email, 12, 300))
        )
          return null;
        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
          include: { barber: { select: { active: true } } },
        });
        if (!user || (user.role === "BARBER" && !user.barber?.active))
          return null;
        const ok = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );
        if (!ok) return null;
        if (
          user.role === "SUPER_ADMIN" &&
          !(await centralFactor(user.id, parsed.data.otp))
        )
          return null;
        return {
          id: user.id,
          credentialVersion: version(user.passwordHash),
          email: user.email,
          name: user.name,
          role: user.role,
          barbershopId: user.barbershopId,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.credentialVersion = user.credentialVersion;
        token.role = user.role;
        token.barbershopId = user.barbershopId ?? null;
      }
      if (!user) {
        if (!token.sub) return null;
        const fresh = await prisma.user.findUnique({
          where: { id: token.sub },
          select: {
            passwordHash: true,
            role: true,
            barbershopId: true,
            barber: { select: { active: true } },
          },
        });
        if (
          !fresh ||
          version(fresh.passwordHash) !== token.credentialVersion ||
          (fresh.role === "BARBER" && !fresh.barber?.active)
        )
          return null;
        token.role = fresh.role;
        token.barbershopId = fresh.barbershopId;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        if (token.sub) session.user.id = token.sub;
        session.user.role = z.enum(Role).safeParse(token.role).data;
        session.user.barbershopId =
          typeof token.barbershopId === "string" ? token.barbershopId : null;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt", maxAge: 28800 },
  secret: process.env.NEXTAUTH_SECRET,
});

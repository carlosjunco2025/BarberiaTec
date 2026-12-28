import { centralFactor, quota } from "@/server/guard";
import { version } from "@/server/access";
import { Role } from "@prisma/client";
import { verify, record } from "@/server/factors";
import { loopback } from "@/server/guard";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

class SecondStep extends CredentialsSignin {
  code = "factor";
}
const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(6).max(256),
  otp: z.string().max(16).optional(),
});

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      credentials: {
        otp: { label: "Código de acceso", type: "text" },
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const parsed = loginSchema.safeParse(credentials);
        if (
          !parsed.success ||
          !(await quota("login:" + parsed.data.email, 12, 300))
        )
          return null;
        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
          include: {
            security: { select: { userId: true } },
            barber: { select: { active: true } },
          },
        });
        if (!user || (user.role === "BARBER" && !user.barber?.active))
          return null;
        const ok = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );
        const ua = request.headers.get("user-agent") || "";
        if (!ok) {
          await record(user.id, ua, true);
          return null;
        }
        const code = parsed.data.otp;
        const legacy =
          user.role === "SUPER_ADMIN" &&
          (!loopback() || !!process.env.CENTRAL_TOTP_SECRET);
        if (user.security || legacy) {
          if (!code) throw new SecondStep();
          if (
            !(user.security
              ? await verify(user.id, code)
              : await centralFactor(user.id, code))
          ) {
            await record(user.id, ua, true);
            throw new SecondStep();
          }
        }
        const access = await record(
          user.id,
          ua,
          false,
          code?.length === 16 && !!user.security,
        );
        return {
          deviceId: access.id,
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
        token.deviceId = user.deviceId;
        token.credentialVersion = user.credentialVersion;
        token.role = user.role;
        token.barbershopId = user.barbershopId ?? null;
      }
      if (!user) {
        if (!token.sub || typeof token.deviceId !== "string") return null;
        const fresh = await prisma.user.findUnique({
          where: { id: token.sub },
          select: {
            logins: {
              where: {
                id: token.deviceId,
                revoked: false,
                expires: { gt: new Date() },
              },
              select: { id: true },
            },
            passwordHash: true,
            role: true,
            barbershopId: true,
            barber: { select: { active: true } },
          },
        });
        if (
          !fresh ||
          !fresh.logins.length ||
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
        if (typeof token.deviceId === "string")
          session.user.deviceId = token.deviceId;
        if (token.sub) session.user.id = token.sub;
        session.user.role = z.enum(Role).safeParse(token.role).data;
        session.user.barbershopId =
          typeof token.barbershopId === "string" ? token.barbershopId : null;
      }
      return session;
    },
  },
  events: {
    async signOut(message) {
      if ("token" in message && typeof message.token?.deviceId === "string")
        await prisma.deviceAccess.updateMany({
          where: { id: message.token.deviceId },
          data: { revoked: true },
        });
    },
  },
  pages: {
    signIn: "/login",
  },
  session: { strategy: "jwt", maxAge: 28800 },
  secret: process.env.NEXTAUTH_SECRET,
});

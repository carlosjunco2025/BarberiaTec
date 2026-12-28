import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { quota } from "@/server/guard";
import { protect, step, verify } from "@/server/factors";
import { version } from "@/server/access";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { TOTP, Secret } from "otpauth";
import { z } from "zod";
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("revoke"), id: z.string().min(1).max(64) }),
  z.object({ action: z.literal("setup"), password: z.string().max(256) }),
  z.object({
    action: z.literal("confirm"),
    password: z.string().max(256),
    secret: z.string().regex(/^[A-Z2-7]{32}$/),
    code: z.string().max(6),
  }),
  z.object({
    action: z.enum(["remove", "renew"]),
    password: z.string().max(256),
    code: z.string().max(16),
  }),
]);
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const done = (body: object = { ok: true }) =>
  Response.json(body, { headers: { "Cache-Control": "private,no-store" } });
export async function POST(req: Request) {
  const s = await auth();
  if (!s?.user.deviceId) return fail("Inicia sesión", 403);
  const userId = s.user.id,
    deviceId = s.user.deviceId;
  const body = schema.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail("Revisa los datos.");
  const d = body.data;
  const others = { userId, id: { not: deviceId }, revoked: false };
  if (d.action === "revoke") {
    await prisma.deviceAccess.updateMany({
      where: { ...others, ...(d.id === "all" ? {} : { AND: { id: d.id } }) },
      data: { revoked: true },
    });
    return done();
  }
  if (!(await quota("factor:" + userId, 12, 600)))
    return fail("Espera unos minutos.", 429);
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    include: { security: true },
  });
  if (!(await bcrypt.compare(d.password, user.passwordHash)))
    return fail("Verifica la contraseña.");
  if (d.action === "setup") {
    if (user.security) return fail("Ya está activo.");
    const otp = new TOTP({
      issuer: "BarberiaTec",
      label: user.email,
      secret: new Secret({ size: 20 }),
    });
    return done({ secret: otp.secret.base32, uri: otp.toString() });
  }
  const codes = Array.from({ length: 8 }, () => randomBytes(8).toString("hex"));
  const recovery = codes.map(version);
  if (d.action === "confirm") {
    const lastStep = step(d.secret, d.code);
    if (user.security || lastStep < 0)
      return fail("Código incorrecto o vencido.");
    await prisma.$transaction([
      prisma.accountFactor.create({
        data: {
          userId,
          lastStep,
          encrypted: protect(userId, d.secret),
          recovery,
        },
      }),
      prisma.deviceAccess.updateMany({
        where: others,
        data: { revoked: true },
      }),
    ]);
  } else {
    if (d.action === "remove" && user.role === "SUPER_ADMIN")
      return fail("El acceso central requiere segundo factor.");
    if (!(await verify(userId, d.code)))
      return fail("Código incorrecto o ya utilizado.");
    await prisma.$transaction([
      d.action === "remove"
        ? prisma.accountFactor.delete({ where: { userId } })
        : prisma.accountFactor.update({
            where: { userId },
            data: { recovery },
          }),
      prisma.deviceAccess.updateMany({
        where: others,
        data: { revoked: true },
      }),
    ]);
  }
  return done({ codes: d.action === "remove" ? [] : codes });
}

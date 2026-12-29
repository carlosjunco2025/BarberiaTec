import { validPassword } from "@/lib/password-policy.mjs";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { decode } from "next-auth/jwt";
import { z } from "zod";
import { quota } from "@/server/guard";
import { version } from "@/server/access";

export async function POST(req: Request) {
  const fail = () => Response.json({ ok: false }, { status: 400 });
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return fail();
  const parsed = z
    .object({
      token: z.string().max(4096).optional(),
      current: z.string().max(256).optional(),
      password: z
        .string()
        .max(72)
        .refine((v) => validPassword(v)),
    })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail();
  const { token, current, password } = parsed.data;
  const recovery = token
    ? await decode({
        token,
        secret: process.env.NEXTAUTH_SECRET!,
        salt: "barber-recovery-v1",
      }).catch(() => null)
    : null;
  const userId = token ? recovery?.sub : (await auth())?.user?.id;
  if (!userId || !(await quota("change:" + userId, 8, 300))) return fail();
  const u = await prisma.user.findUnique({ where: { id: userId } });
  if (!u) return fail();
  if (
    token
      ? recovery?.version !== version(u.passwordHash)
      : !current || !(await bcrypt.compare(current, u.passwordHash))
  )
    return fail();
  if (await bcrypt.compare(password, u.passwordHash)) return fail();
  const result = await prisma.user.updateMany({
    where: { id: userId, passwordHash: u.passwordHash },
    data: { passwordHash: await bcrypt.hash(password, 12) },
  });
  return result.count === 1 ? Response.json({ ok: true }) : fail();
}

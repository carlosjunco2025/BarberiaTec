import { operator } from "@/server/pilot";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { quota } from "@/server/guard";
import { progress25 } from "@/lib/trimly";
import { z } from "zod";
const input = z.union([
  z
    .object({
      action: z.enum(["join", "close", "review"]),
      id: z.string().min(1).max(64),
    })
    .strict(),
  z
    .object({
      action: z.literal("feedback"),
      score: z.number().int().min(1).max(5),
      kind: z.enum(["Idea", "Error", "Experiencia"]),
      message: z.string().trim().min(5).max(700),
    })
    .strict(),
]);
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
export async function POST(req: Request) {
  const body = input.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail("Revisa los datos.");
  const d = body.data;
  if (d.action === "feedback") {
    const a = await requireAdmin();
    if (a?.role !== "OWNER") return fail("Solo para propietarios.", 403);
    const shopId = a.barbershopId;
    if (!(await quota("pilot25:" + shopId, 8, 3600)))
      return fail("Inténtalo más tarde.", 429);
    const run = await prisma.pilotRun.findUnique({ where: { shopId } });
    if (!run || run.closed) return fail("Piloto cerrado.", 403);
    await prisma.supportCase.create({
      data: {
        shopId,
        subject: "Piloto · " + d.kind + " · " + d.score + "/5",
        message: d.message,
      },
    });
    return Response.json({ ok: true });
  }
  if (!(await operator()))
    return fail("Solo para administración central.", 403);
  const error = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(725025)`;
    const now = new Date(),
      shopId = d.id;
    const run = await tx.pilotRun.findUnique({ where: { shopId } });
    if (d.action === "join") {
      const s = await tx.subscription.findUnique({
        where: { barbershopId: shopId },
      });
      if (run || !s?.trial || s.suspended || s.endsAt <= now)
        return "Selecciona una prueba vigente sin piloto previo.";
      if ((await tx.pilotRun.count({ where: { closed: null } })) >= 5)
        return "Ya hay cinco plazas ocupadas.";
      const started = new Date(
        Math.max(+s.createdAt, +s.endsAt - 14 * 86400000),
      );
      if (started > now) return "El periodo aún no ha comenzado.";
      await tx.pilotRun.create({ data: { shopId, started, ends: s.endsAt } });
    } else {
      if (!run || run.closed) return "Piloto no disponible.";
      await tx.pilotRun.update({
        where: { shopId },
        data:
          d.action === "close"
            ? { closed: now }
            : { review: progress25(run.started, run.ends, now).due },
      });
    }
    return null;
  });
  return error ? fail(error, 409) : Response.json({ ok: true });
}

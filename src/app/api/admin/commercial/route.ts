import { prisma } from "@/lib/prisma";
import { operator } from "@/server/pilot";
import { serial, reserved } from "@/server/founders";
import { contacts, phoneKey } from "@/lib/customer-sheet";
import { z } from "zod";
const fields = {
  seller: z.string().max(60),
  district: z.string().trim().max(60),
  source: z.string().trim().max(60),
};
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("campaign"),
    enabled: z.boolean(),
    limit: z.coerce.number().int().min(1).max(50),
    discount: z.coerce.number().int().min(1).max(999),
    ends: z.string().date(),
    goal: z.coerce.number().int().min(1).max(1000),
    cost: z.coerce.number().nonnegative().max(999999),
  }),
  z.object({
    action: z.literal("assign"),
    id: z.string().max(50),
    visit: z.string().datetime().or(z.literal("")),
    ...fields,
  }),
  z.object({
    action: z.literal("import"),
    rows: z
      .array(
        z.object({ name: z.string().max(100), whatsapp: z.string().max(18) }),
      )
      .min(1)
      .max(150),
    ...fields,
  }),
  z.object({
    action: z.literal("story"),
    slug: z
      .string()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      .max(70),
    title: z.string().trim().min(5).max(110),
    summary: z.string().trim().min(5).max(175),
    body: z.string().trim().min(15).max(6000),
    kind: z.enum(["Guía", "Caso real", "Testimonio"]),
    published: z.boolean(),
    verified: z.boolean(),
  }),
]);
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
export async function POST(req: Request) {
  const user = await operator();
  if (!user) return fail("Acceso restringido", 403);
  const body = schema.safeParse(await req.json().catch(() => null));
  if (!body.success) return fail("Revisa los campos y sus límites.");
  const d = body.data;
  if (d.action === "campaign") {
    const ends = new Date(d.ends + "T23:59:59-05:00");
    if (d.enabled && ends <= new Date()) return fail("Elige una fecha futura.");
    const saved = await prisma.$transaction(async (tx) => {
      await serial(tx);
      const min = await tx.commercialPlan.aggregate({
        _min: { cents: true },
        where: { active: true },
      });
      if (
        d.enabled &&
        ((min._min.cents ?? 0) <= d.discount * 100 ||
          (await tx.commercialPlan.count({
            where: {
              active: true,
              cents: { gte: 7900, lte: d.discount * 150 },
            },
          })) ||
          (await tx.founder.count()) + (await reserved(tx)).length > d.limit)
      )
        return false;
      await tx.campaign.create({
        data: {
          id: crypto.randomUUID(),
          enabled: d.enabled,
          discount: d.discount * 100,
          limit: d.limit,
          ends,
          goal: d.goal,
          cost: Math.round(d.cost * 100),
          actor: user.name,
        },
      });
      return true;
    });
    if (!saved)
      return fail(
        "Revisa el límite de plazas y el descuento frente al plan más económico.",
      );
  } else if (d.action === "story") {
    if (d.published && d.kind !== "Guía" && !d.verified)
      return fail("Confirma la autorización y la veracidad antes de publicar.");
    const data = {
      slug: d.slug,
      title: d.title,
      summary: d.summary,
      body: d.body,
      kind: d.kind,
      published: d.published,
    };
    await prisma.story.upsert({
      where: { slug: d.slug },
      create: data,
      update: data,
    });
  } else {
    const info = { district: d.district, seller: d.seller, source: d.source };
    if (
      d.seller &&
      !(await prisma.user.count({
        where: { id: d.seller, barbershopId: null, role: "SUPER_ADMIN" },
      }))
    )
      return fail("Vendedor no disponible.");
    if (d.action === "assign") {
      const row = await prisma.prospect.findUnique({ where: { id: d.id } });
      if (!row) return fail("Contacto no disponible.");
      const data = { ...info, visit: d.visit ? new Date(d.visit) : null };
      await prisma.outreach.upsert({
        where: { prospectId: d.id },
        create: { prospectId: d.id, ...data },
        update: data,
      });
    } else {
      let rows;
      try {
        rows = contacts([
          ["nombre", "whatsapp"],
          ...d.rows.map((r) => [r.name, r.whatsapp]),
        ]);
      } catch {
        return fail("Hay contactos inválidos.");
      }
      const count = await prisma.$transaction(async (tx) => {
        await serial(tx);
        const known = new Set(
          (await tx.prospect.findMany({ select: { phone: true } })).map((p) =>
            phoneKey(p.phone),
          ),
        );
        const fresh = rows
          .filter((r) => {
            const k = phoneKey(r.whatsapp);
            if (known.has(k)) return false;
            known.add(k);
            return true;
          })
          .map((r) => ({
            id: crypto.randomUUID(),
            name: r.name,
            phone: r.whatsapp,
            cents: 0,
            notes: "Importado por " + user.name + "\n",
          }));
        if (fresh.length) {
          await tx.prospect.createMany({ data: fresh });
          await tx.outreach.createMany({
            data: fresh.map((r) => ({ prospectId: r.id, ...info })),
          });
        }
        return fresh.length;
      });
      return Response.json({
        notice:
          "Importados " +
          count +
          " · Duplicados omitidos " +
          (rows.length - count),
      });
    }
  }
  return Response.json({ notice: "Cambios guardados" });
}

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { enabled, Rule, lockShop } from "@/server/saas";
const n = z
  .string()
  .regex(/^\d{1,7}$/)
  .transform(Number);
const id = z.string().min(1).max(80);
const existing = { id, version: n };
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create"),
    name: z.string().trim().min(2).max(60),
    stock: n,
    minimum: n,
    unit: z.enum(["uds", "ml", "g", "pares"]),
  }),
  z.object({
    ...existing,
    action: z.literal("move"),
    kind: z.enum(["Reposición", "Consumo", "Merma"]),
    amount: n.refine((v) => v > 0),
    note: z.string().trim().max(80),
  }),
  z.object({
    ...existing,
    action: z.literal("dose"),
    serviceId: id,
    amount: n,
  }),
  z.object({ ...existing, action: z.literal("minimum"), minimum: n }),
]);
export async function POST(req: Request) {
  const auth = await requireAdmin();
  const fail = (error: string, status = 409) =>
    Response.json({ error }, { status });
  if (
    !auth?.barbershopId ||
    auth.role === "RECEPTION" ||
    req.headers.get("origin") !==
      new URL(process.env.NEXTAUTH_URL || req.url).origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("Sin acceso", 403);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return fail(
      "Revisa los campos. Usa cantidades enteras de hasta 7 cifras.",
      400,
    );
  const d = parsed.data,
    barbershopId = auth.barbershopId,
    actor = auth.session.user!.id!;
  try {
    await prisma.$transaction(async (tx) => {
      await lockShop(tx, barbershopId);
      if (!(await enabled(barbershopId, tx)))
        throw new Rule("Suscripción inactiva.");
      if (d.action === "create") {
        if (
          await tx.supply.findFirst({
            where: {
              barbershopId,
              name: { equals: d.name, mode: "insensitive" },
            },
          })
        )
          throw new Rule("Ya existe un insumo con ese nombre.");
        await tx.supply.create({
          data: {
            barbershopId,
            name: d.name,
            unit: d.unit,
            stock: d.stock,
            minimum: d.minimum,
            moves: {
              create: {
                delta: d.stock,
                balance: d.stock,
                reason: "Stock inicial",
                actor,
              },
            },
          },
        });
        return;
      }
      const row = await tx.supply.findFirst({
        where: { barbershopId, id: d.id, version: d.version },
      });
      if (!row)
        throw new Rule("El inventario cambió. Actualiza antes de continuar.");
      const where = { id: d.id },
        version = { increment: 1 };
      if (d.action === "move") {
        const delta = d.kind === "Reposición" ? d.amount : -d.amount,
          balance = row.stock + delta;
        if (balance < 0 || balance > 9999999)
          throw new Rule("El saldo debe estar entre 0 y 9 999 999.");
        await tx.supply.update({
          where,
          data: {
            stock: balance,
            version,
            moves: {
              create: {
                delta,
                balance,
                actor,
                reason: d.kind + (d.note ? " · " + d.note : ""),
              },
            },
          },
        });
      } else if (d.action === "minimum") {
        await tx.supply.update({
          where,
          data: { version, minimum: d.minimum },
        });
      } else {
        if (
          !(await tx.service.findFirst({
            where: { barbershopId, id: d.serviceId },
          }))
        )
          throw new Rule("Servicio no disponible.");
        const key = { supplyId: d.id, serviceId: d.serviceId };
        if (!d.amount) await tx.supplyDose.deleteMany({ where: key });
        else
          await tx.supplyDose.upsert({
            where: { supplyId_serviceId: key },
            create: { ...key, amount: d.amount },
            update: { amount: d.amount },
          });
        await tx.supply.update({ where, data: { version } });
      }
    });
    return Response.json({ ok: true });
  } catch (e) {
    return e instanceof Rule
      ? fail(e.message)
      : fail("No se pudo guardar el insumo.", 500);
  }
}

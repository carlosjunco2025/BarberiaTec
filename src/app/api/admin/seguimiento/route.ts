import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { demo, contact, lockShop, refreshQueue } from "@/server/retention";
import { z } from "zod";
const int = (min: number, max: number) =>
  z.coerce.number().int().min(min).max(max);
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("deposit"),
    audience: z.enum(["off", "all", "new", "missed", "risk"]),
    mode: z.enum(["fixed", "percent"]),
    amount: z.string().regex(/^\d{1,5}(\.\d{1,2})?$/),
    minutes: int(1, 60),
    freeHours: int(0, 168),
  }),
  z.object({
    action: z.literal("recovery"),
    recovery: z.enum(["on", "off"]),
    adaptive: z.enum(["on", "off"]),
    days: int(7, 120),
    cooldown: int(7, 120),
    message: z.string().trim().max(360),
  }),
  z.object({ action: z.enum(["prepare", "sent"]), id: z.string().max(100) }),
]);
export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (
    !auth?.barbershopId ||
    auth.role === "RECEPTION" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403 });
  const barbershopId = auth.barbershopId;
  const fail = (error: string) => Response.json({ error }, { status: 400 });
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Revisa los campos y sus límites.");
  const d = parsed.data;
  if (d.action === "prepare" || d.action === "sent") {
    const result = await contact(
      barbershopId,
      d.id,
      d.action === "sent",
      process.env.NEXT_PUBLIC_APP_URL || new URL(req.url).origin,
    );
    return result
      ? Response.json(result)
      : fail(
          "Revisa la hora, la autorización y las citas del cliente. Actualiza la cola antes de continuar.",
        );
  }
  let data;
  if (d.action === "deposit") {
    if (!demo())
      return fail("El simulador solo está disponible en la instalación local.");
    const fixed = d.mode === "fixed",
      amount = Number(d.amount);
    if (amount <= 0 || (!fixed && (amount > 100 || !Number.isInteger(amount))))
      return fail("Usa del 1 al 100 % o un importe positivo en soles.");
    data = {
      fixed,
      amount: fixed ? Math.round(amount * 100) : amount,
      audience: d.audience,
      minutes: d.minutes,
      freeHours: d.freeHours,
    };
  } else if (d.action === "recovery") {
    data = {
      days: d.days,
      cooldown: d.cooldown,
      recovery: d.recovery === "on",
      adaptive: d.adaptive === "on",
      message: d.message,
    };
  } else return fail("Acción inválida.");
  const changes = data;
  await prisma.$transaction(async (tx) => {
    await lockShop(tx, barbershopId);
    await tx.shopAutomation.upsert({
      where: { barbershopId },
      create: { barbershopId, ...changes },
      update: changes,
    });
  });
  if (d.action === "recovery") await refreshQueue(barbershopId);
  return Response.json({ ok: true });
}

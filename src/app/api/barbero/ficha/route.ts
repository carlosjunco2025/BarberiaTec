import { prisma } from "@/lib/prisma";
import { currentBarber } from "@/server/barber";
import { lockShop } from "@/server/retention";
import { cleanPhoto } from "@/server/site-photo";
import { quota } from "@/server/guard";
import { z } from "zod";
const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
};
const fail = (error = "Ficha no disponible", status = 403) =>
  Response.json({ error }, { status, headers });
const id = z.string().min(1).max(80),
  field = z.string().trim().max(100);
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save"),
    id,
    style: field.min(1),
    guard: field,
    fade: field,
    top: field,
    product: field,
    notes: z.string().trim().max(800),
    version: z.string().max(40),
  }),
  z.object({ action: z.literal("consent"), id, granted: z.boolean() }),
  z.object({
    action: z.literal("photo"),
    id,
    angle: z.enum(["Frontal", "Lateral", "Posterior"]),
    uri: z.string().max(900000),
  }),
  z.object({ action: z.literal("remove"), id, photoId: id }),
]);
const scope = (b: { id: string; barbershopId: string }) => ({
  barberId: b.id,
  barbershopId: b.barbershopId,
  customer: { barbershopId: b.barbershopId },
  service: { barbershopId: b.barbershopId },
  status: { in: ["CONFIRMED", "COMPLETED"] as ("CONFIRMED" | "COMPLETED")[] },
});
export async function GET(req: Request) {
  const b = await currentBarber();
  if (!b?.enabled) return fail();
  const q = new URL(req.url).searchParams;
  const ap = await prisma.appointment.findFirst({
    where: { ...scope(b), id: q.get("id") ?? "" },
    select: {
      customerId: true,
      customer: {
        select: { photoPermission: { select: { grantedAt: true } } },
      },
    },
  });
  if (!ap) return fail();
  const where = { ...scope(b), customerId: ap.customerId };
  const photo = q.get("photo");
  if (photo) {
    const p = await prisma.cutPhoto.findFirst({
      where: {
        id: photo,
        customerId: ap.customerId,
        cut: { appointment: where },
      },
      select: { content: true },
    });
    return p
      ? new Response(new Uint8Array(p.content), {
          headers: {
            ...headers,
            "Content-Type": "image/webp",
            "Content-Security-Policy": "default-src 'none'",
          },
        })
      : fail();
  }
  const select = {
    startAt: true,
    cut: { include: { photos: { select: { id: true, angle: true } } } },
  };
  const current = await prisma.appointment.findFirstOrThrow({
    where: { ...where, id: q.get("id")! },
    select,
  });
  const history = await prisma.appointment.findMany({
    where: {
      ...where,
      startAt: { lt: current.startAt },
      status: "COMPLETED",
      cut: { isNot: null },
    },
    orderBy: { startAt: "desc" },
    take: 12,
    select,
  });
  return Response.json(
    { current: current.cut, history, granted: !!ap.customer.photoPermission },
    { headers },
  );
}
export async function POST(req: Request) {
  const b = await currentBarber();
  if (!b?.enabled) return fail();
  if (!(await quota("cut:" + b.id, 100, 600)))
    return fail("Espera un momento antes de continuar", 429);
  const reader = req.body?.getReader();
  if (!reader) return fail("Solicitud vacía", 400);
  const parts: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const r = await reader.read();
    if (r.done) break;
    size += r.value.byteLength;
    if (size > 950000) {
      await reader.cancel();
      return fail("Imagen demasiado grande", 413);
    }
    parts.push(r.value);
  }
  const parsed = schema.safeParse(
    await Promise.resolve()
      .then(() => JSON.parse(Buffer.concat(parts).toString()))
      .catch(() => null),
  );
  if (!parsed.success)
    return fail("Revisa la ficha y el formato de la imagen", 400);
  const d = parsed.data;
  const bytes =
    d.action === "photo" ? await cleanPhoto(d.uri).catch(() => null) : null;
  if (d.action === "photo" && !bytes)
    return fail("No se admitió la imagen", 400);
  try {
    return await prisma.$transaction(async (tx) => {
      await lockShop(tx, b.barbershopId);
      const ap = await tx.appointment.findFirst({
        where: {
          ...scope(b),
          id: d.id,
          barber: {
            active: true,
            userId: b.userId,
            barbershopId: b.barbershopId,
          },
        },
        select: { customerId: true, cut: { select: { updatedAt: true } } },
      });
      if(!ap)return fail();
      const { customerId } = ap,
        appointmentId = d.id;
      if (d.action === "consent") {
        if (d.granted)
          await tx.photoPermission.upsert({
            where: { customerId },
            create: { customerId, grantedBy: b.userId },
            update: {},
          });
        else await tx.photoPermission.deleteMany({ where: { customerId } });
      } else if (d.action === "save") {
        if ((ap.cut?.updatedAt.toISOString() ?? "") !== d.version)
          return fail("La ficha cambió. Vuelve a abrirla.", 409);
        const { style, guard, fade, top, product, notes } = d,
          data = { style, guard, fade, top, product, notes };
        await tx.cutRecord.upsert({
          where: { appointmentId },
          create: { appointmentId, ...data },
          update: data,
        });
      } else if (d.action === "photo" && bytes) {
        if (
          !ap.cut ||
          !(await tx.photoPermission.findUnique({ where: { customerId } }))
        )
          return fail(
            "Guarda la ficha y registra el permiso antes de subir fotos.",
          );
        await tx.cutPhoto.create({
          data: { customerId, appointmentId, angle: d.angle, content: bytes },
        });
      } else if (d.action === "remove")
        await tx.cutPhoto.deleteMany({
          where: { customerId, appointmentId, id: d.photoId },
        });
      return Response.json({ ok: true }, { headers });
    });
  } catch {
    return fail(
      "No se guardó el cambio. Revisa los permisos o la vista seleccionada.",
      409,
    );
  }
}

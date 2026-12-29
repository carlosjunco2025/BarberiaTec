import { phoneKey } from "@/lib/customer-sheet";
import { serial } from "@/server/founders";
import { operator } from "@/server/pilot";
import { prisma } from "@/lib/prisma";
import { stages, stage, sample } from "@/lib/pilot";
import { cleanPhoto } from "@/server/site-photo";
import { quota } from "@/server/guard";
import { randomBytes } from "node:crypto";
import { z } from "zod";
const fields = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z.string().regex(/^\+?[1-9]\d{7,14}$/),
  cents: z.number().int().min(0).max(99999999),
  next: z.string().date().or(z.literal("")),
  note: z.string().trim().max(600),
});
const existing = z.object({
  id: z.string().min(1).max(45),
  version: z.string().datetime(),
});
const schema = z.discriminatedUnion("action", [
  fields.extend({ action: z.literal("new") }),
  existing.extend({ action: z.literal("edit"), ...fields.shape }),
  existing.extend({
    action: z.literal("move"),
    stage,
    reason: z.string().trim().max(300).optional(),
  }),
  existing.extend({ action: z.literal("demo"), sample }),
  existing.extend({ action: z.literal("expire") }),
]);
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
export async function POST(req: Request) {
  const user = await operator();
  if (!user) return fail("Acceso restringido", 403);
  if (!(await quota("leads:" + user.id, 100, 300)))
    return fail("Espera unos minutos", 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return fail("Revisa nombre, WhatsApp, precios, fechas y duración.");
  const d = parsed.data;
  const now = new Date();
  const entry = (s: string) =>
    now.toLocaleString("es-PE", { timeZone: "America/Lima" }) +
    " · " +
    user.name +
    " · " +
    s +
    "\n";
  if (d.action === "new") {
    const created = await prisma.$transaction(async (tx) => {
      await serial(tx);
      if (
        (await tx.prospect.findMany({ select: { phone: true } })).some(
          (p) => phoneKey(p.phone) === phoneKey(d.phone),
        )
      )
        return null;
      return tx.prospect.create({
        data: {
          name: d.name,
          phone: d.phone,
          cents: d.cents,
          nextAt: d.next ? new Date(d.next) : null,
          notes: entry(d.note || "Contacto creado"),
        },
      });
    });
    if (!created) return fail("Ya existe ese teléfono en Ventas.", 409);
  } else {
    if (
      d.action === "edit" &&
      (
        await prisma.prospect.findMany({
          where: { id: { not: d.id } },
          select: { phone: true },
        })
      ).some((p) => phoneKey(p.phone) === phoneKey(d.phone))
    )
      return fail("Teléfono repetido.", 409);
    const row = await prisma.prospect.findUnique({ where: { id: d.id } });
    if (!row) return fail("Contacto inexistente", 404);
    if (d.action === "move" && d.stage === "lost" && !d.reason)
      return fail("Indica el motivo del rechazo.");
    if (d.action === "demo" && row.shopId)
      return fail("La demo ya se convirtió en una cuenta.");
    if (d.action === "demo" && d.sample.logo) {
      try {
        d.sample.logo =
          "data:image/webp;base64," +
          (await cleanPhoto(d.sample.logo, true)).toString("base64");
      } catch {
        return fail("Logo inválido.");
      }
    }
    const text =
      d.action === "move"
        ? "Etapa · " + stages[d.stage] + (d.reason ? " · " + d.reason : "")
        : d.action === "edit"
          ? d.note || "Datos actualizados"
          : d.action === "demo"
            ? "Demo válida por siete días"
            : "Enlace desactivado";
    const r = await prisma.prospect.updateMany({
      where: { id: d.id, updatedAt: new Date(d.version) },
      data: {
        notes: entry(text) + row.notes,
        ...(d.action === "move"
          ? { stage: d.stage, reason: d.stage === "lost" ? d.reason : null }
          : d.action === "edit"
            ? {
                name: d.name,
                phone: d.phone,
                cents: d.cents,
                nextAt: d.next ? new Date(d.next) : null,
              }
            : d.action === "demo"
              ? {
                  demo: JSON.stringify(d.sample),
                  token: randomBytes(24).toString("hex"),
                  expires: new Date(Date.now() + 7 * 86400000),
                  stage: "demo",
                }
              : { demo: null, token: null, expires: null }),
      },
    });
    if (!r.count)
      return fail(
        "Otra persona hizo cambios. Actualiza antes de continuar.",
        409,
      );
  }
  return Response.json({ ok: true });
}

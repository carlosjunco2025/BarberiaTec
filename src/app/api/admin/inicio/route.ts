import { validPassword } from "@/lib/password-policy.mjs";
import {
  getSite,
  isTemplate,
  layoutFor,
  levelFor,
  planIssue,
} from "@/lib/site";
import { z } from "zod";
import { Prisma, ServiceCategory } from "@prisma/client";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { lockShop, Rule, accessible } from "@/server/saas";
import { quota } from "@/server/guard";
import { fits } from "@/lib/growth";
const name = z.string().trim().min(2).max(80);
const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const schema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("brand"),
      template: z.string().max(30).optional(),
      version: z.iso.datetime(),
      primaryColor: z.string().regex(/^#[a-f0-9]{6}$/i),
      address: z.string().trim().max(220),
      whatsapp: z
        .string()
        .trim()
        .transform((v) => v.replace(/[ ().-]/g, ""))
        .transform((v) => (/^9\d{8}$/.test(v) ? "+51" + v : v))
        .refine((v) => !v || /^\+?[1-9]\d{7,14}$/.test(v)),
    })
    .strict(),
  z
    .object({
      action: z.literal("service"),
      name,
      price: z
        .string()
        .regex(/^\d{1,5}(\.\d{1,2})?$/)
        .refine((v) => Number(v) > 0),
      category: z.enum(ServiceCategory),
      durationMin: z.coerce.number().int().min(5).max(480),
    })
    .strict(),
  z
    .object({
      action: z.literal("schedule"),
      barberId: z.string().min(1).optional(),
      displayName: name.optional(),
      email: z.string().trim().toLowerCase().email().max(200).optional(),
      password: z
        .string()
        .max(72)
        .refine((v) => validPassword(v))
        .optional(),
      startTime: time,
      endTime: time,
      days: z.array(z.coerce.number().int().min(0).max(6)).min(1).max(7),
    })
    .strict(),
]);
export async function POST(req: Request) {
  const fail = (error: string, status = 400) =>
    Response.json({ error }, { status });
  if (
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("origin") !==
      new URL(process.env.NEXTAUTH_URL || req.url).origin
  )
    return fail("Origen no válido.", 403);
  const auth = await requireAdmin();
  if (auth?.role !== "OWNER")
    return fail("Solo el propietario puede configurar la apertura.", 403);
  const { barbershopId } = auth;
  if (!(await quota("start:" + barbershopId, 30, 300)))
    return fail("Espera unos minutos.", 429);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success)
    return fail(
      "Revisa los campos, el formato del teléfono y los días elegidos.",
    );
  const d = parsed.data;
  try {
    const passwordHash =
      d.action === "schedule" && d.password
        ? await bcrypt.hash(d.password, 12)
        : null;
    const slug = await prisma.$transaction(async (tx) => {
      await lockShop(tx, barbershopId);
      const where = { barbershopId };
      const shop = await tx.barbershop.findUniqueOrThrow({
        where: { id: barbershopId },
        include: {
          activation: true,
          subscription: { include: { plan: true } },
          site: { select: { version: true } },
        },
      });
      if (!accessible(shop.subscription))
        throw new Rule("Revisa tu suscripción.");
      if (d.action === "brand") {
        if (
          shop.updatedAt.toISOString() !== d.version ||
          shop.activation?.brandAt
        )
          throw new Rule("Los datos cambiaron. Recarga la página.");
        if (d.template) {
          if (shop.site || !isTemplate(d.template))
            throw new Rule("El diseño cambió. Recarga la página.");
          const site = {
            ...getSite({
              ...shop,
              primaryColor: d.primaryColor,
              address: d.address,
            }),
            theme: d.template,
            order: layoutFor(d.template),
          };
          const issue = planIssue(site, levelFor(shop.subscription?.plan.name));
          if (issue) throw new Rule(issue);
          await tx.siteEdition.create({
            data: { barbershopId, version: 1, published: JSON.stringify(site) },
          });
        }
        await tx.barbershop.update({
          where: { id: barbershopId },
          data: {
            primaryColor: d.primaryColor,
            address: d.address || null,
            whatsapp: d.whatsapp || null,
          },
        });
        await tx.activation.upsert({
          where,
          create: { barbershopId, brandAt: new Date(), channel: "existing" },
          update: { brandAt: new Date() },
        });
      } else if (d.action === "service") {
        if (await tx.service.count({ where: { barbershopId, visible: true } }))
          throw new Rule("Ya hay servicios publicados. Usa el catálogo.");
        await tx.service.create({
          data: {
            barbershopId,
            name: d.name,
            price: d.price,
            durationMin: d.durationMin,
            category: d.category,
          },
        });
      } else {
        const service = await tx.service.findFirst({
          where: { barbershopId, visible: true },
          orderBy: { durationMin: "asc" },
        });
        if (!service || !fits(d.startTime, d.endTime, service.durationMin))
          throw new Rule(
            "El turno debe permitir al menos un servicio completo.",
          );
        const team = await tx.barber.findMany({
          where: { barbershopId, active: true },
          include: { schedules: true },
        });
        if (team.some((b) => b.schedules.length))
          throw new Rule("Ya existe un horario. Usa Horarios para editarlo.");
        let barberId = d.barberId;
        if (team.length) {
          if (!team.some((b) => b.id === barberId))
            throw new Rule("Selecciona un barbero activo de este local.");
        } else {
          if (
            barberId ||
            !passwordHash ||
            !d.email ||
            !d.displayName ||
            (shop.subscription && shop.subscription.seats < 1)
          )
            throw new Rule("Revisa la cuenta del primer barbero.");
          const user = await tx.user.create({
            data: {
              role: "BARBER",
              barbershopId,
              email: d.email,
              name: d.displayName,
              passwordHash,
            },
          });
          barberId = (
            await tx.barber.create({
              data: {
                barbershopId,
                userId: user.id,
                displayName: d.displayName,
              },
            })
          ).id;
        }
        await tx.workSchedule.createMany({
          data: [...new Set(d.days)].map((dayOfWeek) => ({
            barberId: barberId!,
            dayOfWeek,
            startTime: d.startTime,
            endTime: d.endTime,
          })),
        });
      }
      if (
        (await tx.service.count({ where: { barbershopId, visible: true } })) &&
        (await tx.workSchedule.count({
          where: { barber: { barbershopId, active: true } },
        }))
      ) {
        await tx.activation.updateMany({
          where: { barbershopId, readyAt: null },
          data: { readyAt: new Date() },
        });
      }
      return shop.slug;
    });
    revalidatePath("/" + slug, "layout");
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof Rule) return fail(e.message, 409);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return fail(
        "Ese correo ya está registrado. Usa un correo distinto para el acceso del barbero.",
        409,
      );
    return fail(
      "No se guardó este paso. Recarga la página para comprobar tu progreso.",
      500,
    );
  }
}

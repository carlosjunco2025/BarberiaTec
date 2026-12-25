import { enabled, ready } from "@/server/saas";
import { z } from "zod";
import { Prisma, ServiceCategory, PaymentMethod } from "@prisma/client";
import bcrypt from "bcryptjs";
import { startOfDay, addDays, format } from "date-fns";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { totals } from "@/server/till";

const id = z.string().min(1);
const name = z.string().trim().min(1).max(100);
const text = z.string().trim().max(1000).default("");
const amount = z
  .string()
  .regex(/^\d{1,8}(\.\d{1,2})?$/)
  .transform((v) => new Prisma.Decimal(v));
const method = z.enum(PaymentMethod);
const picture = z
  .union([z.literal(""), z.url({ protocol: /^https$/ }).max(600)])
  .optional();
const units = z.coerce.number().int().min(0).max(1000000);
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("automation"),
    mode: z.enum(["manual", "auto"]),
    reminders: z.enum(["both", "day", "soon", "off"]),
  }),
  z.object({
    action: z.literal("product"),
    id: id.optional(),
    name,
    price: amount,
    stock: units,
    lowStockAlert: units,
    imageUrl: picture,
    visible: z.enum(["true", "false"]),
    version: id.optional(),
  }),
  z.object({
    action: z.literal("sale"),
    id,
    version: id,
    quantity: units.min(1),
    method,
  }),
  z.object({
    action: z.literal("service"),
    id: id.optional(),
    name,
    description: text,
    category: z.enum(ServiceCategory),
    durationMin: z.coerce.number().int().min(5).max(1440),
    price: amount,
    visible: z.enum(["true", "false"]),
  }),
  z.object({ action: z.literal("remove"), id }),
  z.object({
    action: z.literal("barber"),
    id: id.optional(),
    displayName: name,
    specialty: text,
    bio: text,
    commissionPercent: z.coerce.number().min(0).max(100),
    active: z.enum(["true", "false"]),
    email: z.string().trim().toLowerCase().email(),
    password: z
      .string()
      .min(12)
      .refine((v) => Buffer.byteLength(v) <= 72)
      .optional(),
  }),
  z.object({
    action: z.literal("customer"),
    id: id.optional(),
    name,
    whatsapp: z
      .string()
      .trim()
      .regex(/^\+?[0-9]{6,15}$/),
    notes: text,
    preferences: text,
  }),
  z.object({
    action: z.literal("appointment"),
    id,
    status: z.enum(["CONFIRMED", "CANCELLED", "NO_SHOW", "COMPLETED"]),
    method: method.optional(),
  }),
  z.object({
    action: z.literal("cash"),
    type: z.enum(["INGRESO", "EGRESO"]),
    amount: amount.refine((n) => n.gt(0)),
    concept: name,
    method,
  }),
  z.object({ action: z.literal("close"), countedCash: amount, notes: text }),
  z.object({
    action: z.literal("shop"),
    primaryColor: z
      .string()
      .regex(/^#[0-9a-f]{6}$/i)
      .optional(),
    logoUrl: picture,
    name,
    address: text.optional(),
    phone: text,
    whatsapp: z
      .string()
      .trim()
      .max(32)
      .transform((value) => value.replace(/[\s().-]/g, ""))
      .transform((value) => (/^9\d{8}$/.test(value) ? "+51" + value : value))
      .refine((value) => !value || /^\+?[1-9]\d{7,14}$/.test(value))
      .optional(),
    openingPolicies: text,
    cancelPolicies: text,
  }),
  z.object({ action: z.literal("removeShift"), id }),
]);

class Conflict extends Error {}
const error = (error: string, status: number) =>
  Response.json({ error }, { status });

export async function POST(req: Request) {
  const auth = await requireAdmin();
  if (!auth?.barbershopId) return error("Inicia sesión", 401);
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    return error("Usa JSON", 415);
  const parsed = schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    if (
      parsed.error.issues.some(
        (issue) => issue.path[0] === "whatsapp" && issue.code === "custom",
      )
    )
      return error(
        "Revisa el WhatsApp. Incluye el código de país y el número, sin letras.",
        400,
      );
    return error("Revisa los campos, el formato y los importes.", 400);
  }
  const d = parsed.data;
  if (
    auth.role === "RECEPTION" &&
    !["customer", "appointment", "cash"].includes(d.action)
  )
    return error("Se requiere propietario", 403);
  const barbershopId = auth.barbershopId;
  const scope = { barbershopId };
  try {
    const hash =
      d.action === "barber" && d.password
        ? await bcrypt.hash(d.password, 10)
        : undefined;
    await prisma.$transaction(async (tx) => {
      // Serialize payments, edits and closing for this shop only.
      await tx.$queryRaw`SELECT id FROM "Barbershop" WHERE id = ${barbershopId} FOR UPDATE`;
      if (!(await enabled(barbershopId, tx)))
        throw new Conflict("Suscripción inactiva");
      const now = new Date();
      const date = new Date(format(now, "yyyy-MM-dd") + "T00:00:00Z");
      if (
        d.action === "cash" ||
        d.action === "sale" ||
        d.action === "close" ||
        (d.action === "appointment" && d.status === "COMPLETED")
      ) {
        if (await tx.cashClosing.findFirst({ where: { ...scope, date } }))
          throw new Conflict("La caja de hoy ya está cerrada.");
      }
      switch (d.action) {
        case "product": {
          const data = {
            name: d.name,
            price: d.price,
            stock: d.stock,
            lowStockAlert: d.lowStockAlert,
            visible: d.visible === "true",
            imageUrl: d.imageUrl || null,
          };
          if (!d.id) await tx.product.create({ data: { ...scope, ...data } });
          else {
            const item = await tx.product.findFirstOrThrow({
              where: { ...scope, id: d.id },
            });
            if (item.updatedAt.toISOString() !== d.version)
              throw new Conflict(
                "Producto actualizado. Recarga el inventario.",
              );
            await tx.product.update({ where: { ...scope, id: item.id }, data });
          }
          break;
        }
        case "sale": {
          const item = await tx.product.findFirstOrThrow({
            where: { ...scope, id: d.id },
          });
          if (
            item.updatedAt.toISOString() !== d.version ||
            item.stock < d.quantity
          )
            throw new Conflict(
              "Stock insuficiente o modificado. Recarga el inventario.",
            );
          const value = item.price.times(d.quantity);
          if (value.gt("99999999.99") || !value.gt(0))
            throw new Conflict("Revisa el total de venta.");
          await tx.product.update({
            where: { ...scope, id: item.id },
            data: { stock: { decrement: d.quantity } },
          });
          await tx.cashEntry.create({
            data: {
              ...scope,
              date: now,
              type: "INGRESO",
              method: d.method,
              amount: value,
              concept: "Venta · " + d.quantity + " × " + item.name,
            },
          });
          break;
        }
        case "service": {
          const data = {
            name: d.name,
            description: d.description,
            category: d.category,
            price: d.price,
            durationMin: d.durationMin,
            visible: d.visible === "true",
          };
          if (d.id)
            await tx.service.update({ where: { id: d.id, ...scope }, data });
          else await tx.service.create({ data: { ...scope, ...data } });
          break;
        }
        case "remove": {
          if (
            await tx.appointment.count({ where: { ...scope, serviceId: d.id } })
          )
            throw new Conflict(
              "Tiene historial. Oculta el servicio para conservar las citas.",
            );
          await tx.service.delete({ where: { id: d.id, ...scope } });
          break;
        }
        case "barber": {
          if (d.active === "true" && (await ready(tx))) {
            const sub = await tx.subscription.findUnique({
              where: { barbershopId },
            });
            if (
              sub &&
              (await tx.barber.count({
                where: {
                  barbershopId,
                  active: true,
                  ...(d.id ? { id: { not: d.id } } : {}),
                },
              })) >= sub.seats
            )
              throw new Conflict(
                "Has alcanzado el límite de barberos activos de tu plan.",
              );
          }
          const data = {
            displayName: d.displayName,
            specialty: d.specialty,
            bio: d.bio,
            active: d.active === "true",
            commissionPercent: d.commissionPercent,
          };
          const user = { email: d.email, name: d.displayName };
          if (d.id)
            await tx.barber.update({
              where: { id: d.id, ...scope },
              data: { ...data, user: { update: user } },
            });
          else {
            if (!hash) throw new Conflict("Falta la contraseña inicial.");
            const account = await tx.user.create({
              data: { ...scope, ...user, role: "BARBER", passwordHash: hash },
            });
            await tx.barber.create({
              data: { ...scope, ...data, userId: account.id },
            });
          }
          break;
        }
        case "customer": {
          if (
            await tx.customer.findFirst({
              where: {
                ...scope,
                whatsapp: d.whatsapp,
                ...(d.id ? { id: { not: d.id } } : {}),
              },
            })
          )
            throw new Conflict("El WhatsApp ya está registrado.");
          const data = {
            name: d.name,
            whatsapp: d.whatsapp,
            notes: d.notes,
            preferences: d.preferences,
          };
          if (d.id)
            await tx.customer.update({ where: { ...scope, id: d.id }, data });
          else
            await tx.customer.create({
              data: { ...scope, ...data, loyalty: { create: {} } },
            });
          break;
        }
        case "appointment": {
          const ap = await tx.appointment.findFirstOrThrow({
            where: { ...scope, id: d.id },
            include: { barber: true, service: true },
          });
          if (
            !["PENDING", "CONFIRMED"].includes(ap.status) ||
            (d.status === "CONFIRMED" && ap.status !== "PENDING")
          )
            throw new Conflict("Estado ya actualizado. Recarga la agenda.");
          if (["COMPLETED", "NO_SHOW"].includes(d.status) && ap.startAt > now)
            throw new Conflict("La cita aún no empieza.");
          if (d.status === "COMPLETED") {
            if (!d.method || ap.status !== "CONFIRMED")
              throw new Conflict("Confirma la cita y elige el método de pago.");
            const commissionAmt = ap.priceFinal
              .times(ap.barber.commissionPercent)
              .div(100)
              .toDecimalPlaces(2);
            await tx.appointment.update({
              where: { id: d.id, ...scope },
              data: { status: d.status, commissionAmt },
            });
            await tx.cashEntry.create({
              data: {
                ...scope,
                date: now,
                type: "INGRESO",
                method: d.method,
                amount: ap.priceFinal,
                concept: ap.service.name + " · " + ap.id,
              },
            });
            await tx.loyaltyCard.upsert({
              where: { customerId: ap.customerId },
              create: { customerId: ap.customerId, visits: 1 },
              update: { visits: { increment: 1 } },
            });
          } else
            await tx.appointment.update({
              where: { id: d.id, ...scope },
              data: { status: d.status },
            });
          break;
        }
        case "cash":
          await tx.cashEntry.create({
            data: {
              ...scope,
              date: now,
              type: d.type,
              concept: d.concept,
              method: d.method,
              amount: d.amount,
            },
          });
          break;
        case "close": {
          const entries = await tx.cashEntry.findMany({
            where: {
              ...scope,
              date: { gte: startOfDay(now), lt: addDays(startOfDay(now), 1) },
            },
          });
          const { income, expenses, methods } = totals(entries);
          await tx.cashClosing.create({
            data: {
              ...scope,
              date,
              notes: d.notes,
              byMethod: methods,
              totalIngresos: income,
              totalEgresos: expenses,
              expectedCash: methods.EFECTIVO,
              countedCash: d.countedCash,
              difference: d.countedCash.minus(methods.EFECTIVO),
            },
          });
          break;
        }
        case "automation": {
          const options = {
            autoConfirm: d.mode === "auto",
            reminders: d.reminders,
          };
          await tx.bookingPolicy.upsert({
            where: { barbershopId },
            create: { barbershopId, ...options },
            update: options,
          });
          break;
        }
        case "shop":
          await tx.barbershop.update({
            where: { id: barbershopId },
            data: {
              name: d.name,
              primaryColor: d.primaryColor,
              logoUrl: d.logoUrl,
              address: d.address,
              phone: d.phone,
              whatsapp: d.whatsapp,
              openingPolicies: d.openingPolicies,
              cancelPolicies: d.cancelPolicies,
            },
          });
          break;
        case "removeShift": {
          const deleted = await tx.workSchedule.deleteMany({
            where: { id: d.id, barber: scope },
          });
          if (!deleted.count) throw new Conflict("Horario no disponible.");
          break;
        }
      }
    });
    return Response.json({ ok: true });
  } catch (e) {
    if (e instanceof Conflict) return error(e.message, 409);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return error("Ya existe ese registro.", 409);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025")
      return error("No encontrado", 404);
    return error("No se guardó la operación.", 500);
  }
}

import { consume } from "@/server/consume";
import { activePasses } from "@/server/passes";
import { eligible } from "@/lib/memberships";
import { demo } from "@/server/retention";
import { cancellationState } from "@/lib/retention";
import { buildTicket, TicketError, type Line } from "@/lib/ticket";
import { limaDay } from "@/lib/notices";
import { catalog, choices } from "@/server/loyalty";
import { quote, rank } from "@/lib/loyalty";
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
const percent = z.coerce
  .number()
  .min(0)
  .max(100)
  .transform((n) => Math.round(n * 100) / 100);
const basket = z
  .string()
  .max(16000)
  .transform((v, ctx) => {
    try {
      return JSON.parse(v);
    } catch {
      ctx.addIssue({ code: "custom", message: "Ticket inválido" });
      return z.NEVER;
    }
  })
  .pipe(
    z
      .array(
        z.object({
          id: id.max(100),
          kind: z.enum(["product", "service"]),
          quantity: z.number().int().min(1).max(999),
          unit: z.number().int().nonnegative(),
        }),
      )
      .max(60),
  );
const schema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("rewardRate"),
    rate: z.coerce.number().int().min(0).max(10),
  }),
  z.object({
    action: z.literal("permission"),
    id,
    allow: z.enum(["yes", "no"]),
    number: z.string().max(30),
  }),
  z.object({ action: z.literal("contact"), id, promotionId: id }),
  z.object({
    action: z.literal("toggleOffer"),
    id,
    active: z.enum(["true", "false"]),
  }),
  z.object({
    action: z.literal("offer"),
    name,
    code: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9_-]{3,24}$/),
    starts: z.iso.date(),
    ends: z.iso.date(),
    percent: z.coerce.number().int().min(1).max(99),
    points: z.coerce.number().int().min(0).max(1000000),
    minimum: z
      .string()
      .regex(/^\d{1,7}(\.\d{1,2})?$/)
      .transform((v) => Math.round(Number(v) * 100)),
    limit: z.coerce.number().int().min(0).max(1000000),
    message: z.string().trim().max(350),
  }),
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
    action: z.literal("rates"),
    id,
    productPercent: percent,
    base: percent,
    serviceId: z.string().max(100),
    special: z.union([z.literal(""), percent]),
  }),
  z.object({
    action: z.literal("appointment"),
    passId: id.optional(),
    passCycle: z.coerce.number().int().nonnegative().optional(),
    basket: basket.optional(),
    second: z.union([method, z.literal("")]).optional(),
    part: amount.optional(),
    id,
    promotionId: z.string().max(80).optional(),
    expected: z.coerce.number().int().nonnegative().optional(),
    expectedBalance: z.coerce.number().int().nonnegative().optional(),
    expectedRate: z.coerce.number().int().nonnegative().optional(),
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
        case "rewardRate":
          await tx.rewardsPolicy.upsert({
            where: { barbershopId },
            create: { ...scope, rate: d.rate },
            update: { rate: d.rate },
          });
          break;
        case "offer": {
          if (d.starts > d.ends || d.ends < limaDay(now))
            throw new Conflict("Revisa la vigencia de la promoción.");
          const {
            name,
            code,
            starts,
            ends,
            percent,
            points,
            minimum,
            limit,
            message,
          } = d;
          await tx.promotion.create({
            data: {
              ...scope,
              name,
              code,
              starts,
              ends,
              percent,
              points,
              minimum,
              limit,
              message,
            },
          });
          break;
        }
        case "toggleOffer":
          await tx.promotion.update({
            where: { ...scope, id: d.id },
            data: { active: d.active === "true" },
          });
          break;
        case "permission": {
          const c = await tx.customer.findFirstOrThrow({
            where: { ...scope, id: d.id, whatsapp: d.number },
          });
          if (d.allow === "no")
            await tx.recoveryJob.deleteMany({
              where: { ...scope, customerId: c.id, state: "ready" },
            });
          if (d.allow === "no")
            await tx.marketingPermission.deleteMany({
              where: { customerId: c.id },
            });
          else
            await tx.marketingPermission.upsert({
              where: { customerId: c.id },
              create: { customerId: c.id, whatsapp: c.whatsapp },
              update: { whatsapp: c.whatsapp, grantedAt: now },
            });
          break;
        }
        case "contact": {
          const c = await tx.customer.findFirstOrThrow({
            where: { ...scope, id: d.id },
            include: { marketing: true },
          });
          if (c.marketing?.whatsapp !== c.whatsapp)
            throw new Conflict("El cliente no tiene permiso vigente.");
          const rules = await catalog(tx, barbershopId, now);
          if (!rules.active.some((p) => p.id === d.promotionId))
            throw new Conflict("La campaña no está vigente.");
          await tx.campaignContact.create({
            data: { customerId: c.id, promotionId: d.promotionId },
          });
          break;
        }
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
            await tx.memberPlan.count({
              where: { ...scope, services: { has: d.id } },
            })
          )
            throw new Conflict(
              "Este servicio pertenece a un plan. Puedes ocultarlo.",
            );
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
          if (d.id) {
            await tx.customer.update({ where: { ...scope, id: d.id }, data });
            await tx.recoveryJob.deleteMany({
              where: {
                ...scope,
                customerId: d.id,
                state: "ready",
                customer: { marketing: { whatsapp: { not: d.whatsapp } } },
              },
            });
            await tx.marketingPermission.deleteMany({
              where: { customerId: d.id, whatsapp: { not: d.whatsapp } },
            });
          } else
            await tx.customer.create({
              data: { ...scope, ...data, loyalty: { create: {} } },
            });
          break;
        }
        case "rates": {
          const barber = await tx.barber.findFirstOrThrow({
            where: { id: d.id, ...scope },
          });
          const rates = {
            ...((barber.serviceRates as Record<string, number>) ?? {}),
          };
          if (d.serviceId) {
            await tx.service.findFirstOrThrow({
              where: { id: d.serviceId, ...scope },
            });
            if (d.special === "") delete rates[d.serviceId];
            else rates[d.serviceId] = d.special;
          }
          await tx.barber.update({
            where: { id: d.id, ...scope },
            data: {
              productPercent: d.productPercent,
              commissionPercent: d.base,
              serviceRates: rates,
            },
          });
          break;
        }
        case "appointment": {
          const ap = await tx.appointment.findFirstOrThrow({
            where: {
              ...scope,
              id: d.id,
              customer: scope,
              service: scope,
              barber: scope,
            },
            include: { barber: true, service: true, deposit: true },
          });
          if (
            !["PENDING", "CONFIRMED"].includes(ap.status) ||
            (d.status === "CONFIRMED" && ap.status !== "PENDING")
          )
            throw new Conflict("Estado ya actualizado. Recarga la agenda.");
          if (ap.deposit) {
            if (ap.deposit.state === "waiting" && d.status !== "CANCELLED")
              throw new Conflict(
                "El cliente todavía debe simular su adelanto.",
              );
            if (
              d.status === "COMPLETED" &&
              (!demo() || ap.deposit.state !== "paid")
            )
              throw new Conflict("Revisa el adelanto de prueba.");
            if (d.status === "CANCELLED" || d.status === "NO_SHOW") {
              const state =
                d.status === "NO_SHOW"
                  ? "retained"
                  : cancellationState(
                      ap.deposit.state,
                      ap.startAt,
                      ap.deposit.freeHours,
                      now,
                      true,
                    );
              const result = await tx.appointmentDeposit.updateMany({
                where: { appointmentId: ap.id, state: ap.deposit.state },
                data: { state, resolvedAt: now },
              });
              if (!result.count) throw new Conflict("El adelanto ya cambió.");
            }
          }
          if (["COMPLETED", "NO_SHOW"].includes(d.status) && ap.startAt > now)
            throw new Conflict("La cita aún no empieza.");
          if (ap.arrivedAt && d.status === "NO_SHOW")
            throw new Conflict("Ya se registró la llegada del cliente.");
          if (ap.finishedAt && d.status === "CANCELLED")
            throw new Conflict(
              "El barbero ya terminó el servicio. Revisa el cobro pendiente.",
            );
          if (d.status === "COMPLETED") {
            if (!d.method || ap.status !== "CONFIRMED")
              throw new Conflict("Confirma la cita y elige el método de pago.");
            await consume(
              tx,
              barbershopId,
              ap.serviceId,
              "Cita · " + ap.service.name,
              auth.session.user!.id!,
            );
            const card = await tx.loyaltyCard.findUnique({
              where: { customerId: ap.customerId },
            });
            const balance = card?.points ?? 0;
            const gross = ap.priceFinal.times(100).toNumber();
            const rules = await catalog(tx, barbershopId, now);
            const used = d.promotionId
              ? await tx.loyaltyEntry.findFirst({
                  where: {
                    ...scope,
                    customerId: ap.customerId,
                    promotionId: d.promotionId,
                  },
                })
              : null;
            const offer = choices(
              rules,
              balance,
              gross,
              new Set(used ? [used.promotionId] : []),
            ).options.find((o) => o.id === d.promotionId);
            if (d.promotionId && !offer)
              throw new Conflict(
                "Beneficio agotado, vencido o no disponible. Actualiza la agenda.",
              );
            let covered = 0;
            if (d.passId) {
              const member = (
                await activePasses(barbershopId, [ap.customerId], now, tx)
              ).get(ap.customerId);
              const benefit = eligible(member, ap.serviceId, now);
              covered = gross - (ap.deposit?.cents ?? 0);
              if (
                !benefit ||
                benefit.id !== d.passId ||
                benefit.cycle !== d.passCycle ||
                d.promotionId ||
                covered <= 0
              )
                throw new Conflict(
                  "El cupo o periodo cambió. Actualiza la agenda y revisa el plan.",
                );
              await tx.passUsage.create({
                data: {
                  appointmentId: ap.id,
                  passId: benefit.id,
                  cycle: benefit.cycle,
                  covered,
                },
              });
            }
            const { net, spent, earned, discount } = quote(
              gross,
              covered ? 0 : rules.rate,
              offer,
            );
            if (
              ((offer || d.expected !== undefined) && d.expected !== net) ||
              (d.expectedBalance !== undefined &&
                d.expectedBalance !== balance) ||
              (d.expectedRate !== undefined && d.expectedRate !== rules.rate)
            )
              throw new Conflict(
                "El importe, el saldo o la regla de puntos cambió. Actualiza la agenda.",
              );
            const charged = new Prisma.Decimal(net).div(100);
            const rates = (ap.barber.serviceRates ?? {}) as Record<
              string,
              number
            >;
            const serviceRate = (key: string) =>
              rates[key] ?? Number(ap.barber.commissionPercent);
            const lines: Line[] = [
              {
                kind: "service",
                id: ap.serviceId,
                name: ap.service.name,
                quantity: 1,
                unit: net,
                rate: serviceRate(ap.serviceId),
              },
            ];
            const seen = new Set(["service:" + ap.serviceId]);
            for (const line of d.basket ?? []) {
              const key = line.kind + ":" + line.id;
              if (seen.has(key)) throw new Conflict("Hay líneas duplicadas.");
              seen.add(key);
              const where = { ...scope, id: line.id };
              const item =
                line.kind === "product"
                  ? await tx.product.findFirstOrThrow({ where })
                  : await tx.service.findFirstOrThrow({ where });
              if (!item.price.times(100).eq(line.unit))
                throw new Conflict(
                  "El precio cambió. Vuelve a abrir el ticket.",
                );
              if (line.kind === "product") {
                const result = await tx.product.updateMany({
                  where: { ...where, stock: { gte: line.quantity } },
                  data: { stock: { decrement: line.quantity } },
                });
                if (!result.count)
                  throw new Conflict(
                    "Stock insuficiente para " +
                      item.name +
                      ". Vuelve a abrir el ticket.",
                  );
              }
              lines.push({
                ...line,
                name: item.name,
                rate:
                  line.kind === "product"
                    ? Number(ap.barber.productPercent)
                    : serviceRate(line.id),
              });
            }
            const ticket = buildTicket(
              lines,
              d.method,
              d.second || undefined,
              d.part?.times(100).toNumber(),
              ap.deposit?.cents,
              covered,
            );
            if (ap.deposit)
              await tx.appointmentDeposit.update({
                where: { appointmentId: ap.id },
                data: { state: "used", resolvedAt: now },
              });
            const commissionAmt = new Prisma.Decimal(ticket.commission).div(
              100,
            );
            await tx.appointment.update({
              where: { id: d.id, ...scope },
              data: {
                status: d.status,
                commissionAmt,
                priceFinal: charged,
                ticket,
                finishedAt: ap.finishedAt ?? now,
              },
            });
            if (ticket.payments.length)
              await tx.cashEntry.createMany({
                data: ticket.payments.map((payment) => ({
                  ...scope,
                  date: now,
                  type: "INGRESO" as const,
                  method: payment.method,
                  amount: new Prisma.Decimal(payment.amount).div(100),
                  concept:
                    ticket.items
                      .map(
                        (i) =>
                          (i.quantity > 1 ? i.quantity + " × " : "") + i.name,
                      )
                      .join(" + ") +
                    " · " +
                    ap.id,
                })),
              });
            const visits = (card?.visits ?? 0) + 1;
            const next = {
              visits,
              points: balance - spent + earned,
              level: rank(visits),
            };
            await tx.loyaltyCard.upsert({
              where: { customerId: ap.customerId },
              create: { customerId: ap.customerId, ...next },
              update: next,
            });
            await tx.loyaltyEntry.create({
              data: {
                ...scope,
                appointmentId: ap.id,
                customerId: ap.customerId,
                promotionId: offer?.id,
                gross: ap.priceFinal,
                discount: new Prisma.Decimal(discount).div(100),
                earned,
                spent,
                balance: next.points,
              },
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
    if (e instanceof Conflict || e instanceof TicketError)
      return error(e.message, 409);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002")
      return error("Ya existe ese registro.", 409);
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2025")
      return error("No encontrado", 404);
    return error("No se guardó la operación.", 500);
  }
}

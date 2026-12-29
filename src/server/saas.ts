import { benefits, deal, rate, serial } from "./founders";
import type { Prisma, Subscription, BillingOrder } from "@prisma/client";
import { addMonths, addDays } from "date-fns";
import { prisma } from "../lib/prisma";

export class Rule extends Error {}
type Tx = Prisma.TransactionClient;
type Access = Pick<
  Subscription,
  "trial" | "suspended" | "endsAt" | "cancelAtEnd"
>;
export const pen = (cents: number) => "S/ " + (cents / 100).toFixed(2);
export const status = (s: Access | null, now = new Date()) =>
  !s
    ? "Sin migrar"
    : s.suspended
      ? "Suspendida"
      : s.endsAt <= now
        ? s.cancelAtEnd
          ? "Cancelada"
          : "Vencida"
        : s.cancelAtEnd
          ? "Baja programada"
          : s.trial
            ? "Prueba"
            : "Activa";
export function accessible(s: Access | null, now = new Date()) {
  return !s || (!s.suspended && s.endsAt > now);
}
export async function ready(db: Tx = prisma) {
  const [row] = await db.$queryRaw<
    { ok: boolean }[]
  >`SELECT to_regclass('"Subscription"') IS NOT NULL AS ok`;
  return row.ok;
}
export async function enabled(barbershopId: string, db: Tx = prisma) {
  if (!(await ready(db))) return true;
  return accessible(
    await db.subscription.findUnique({ where: { barbershopId } }),
  );
}
export async function publicAccess(slug: string) {
  if (!(await ready())) return true;
  const s = await prisma.subscription.findFirst({
    where: { barbershop: { slug } },
  });
  return accessible(s);
}
export const event = (db: Tx, actor: string, detail: string, shopId?: string) =>
  db.platformEvent.create({ data: { actor, detail, shopId } });
export const lockShop = async (db: Tx, id: string) => {
  const rows = await db.$queryRaw<
    { id: string }[]
  >`SELECT id FROM "Barbershop" WHERE id=${id} FOR UPDATE`;
  if (!rows.length) throw new Rule("Barbería inexistente.");
};
export async function checkSeats(tx: Tx, barbershopId: string, seats: number) {
  const count = await tx.barber.count({
    where: { barbershopId, active: true },
  });
  if (count > seats)
    throw new Rule(
      "Hay " +
        count +
        " barberos activos. Elige un plan con más plazas o desactiva perfiles.",
    );
}
export async function offer(
  tx: Tx,
  barbershopId: string,
  planId: string,
  actor: string,
) {
  const plan = await tx.commercialPlan.findUnique({ where: { id: planId } });
  if (!plan?.active) throw new Rule("Plan no disponible.");
  await checkSeats(tx, barbershopId, plan.seats);
  await serial(tx);
  const promotion = await deal(tx, barbershopId);
  const cents = rate(plan.cents, promotion);
  const open = await tx.billingOrder.findFirst({
    where: { barbershopId, state: { in: ["OPEN", "REVIEW"] } },
  });
  if (open?.state === "REVIEW") throw new Rule("Ya hay un pago en revisión.");
  if (
    open?.planId === planId &&
    open.cents === cents &&
    !(await tx.quote.count({
      where: { orderId: open.id, until: { lte: new Date() } },
    })) &&
    open.seats === plan.seats
  )
    return;
  if (open)
    await tx.billingOrder.update({
      where: { id: open.id },
      data: { state: "VOID" },
    });
  const order = await tx.billingOrder.create({
    data: {
      barbershopId,
      planId,
      planName: plan.name,
      seats: plan.seats,
      cents,
    },
  });
  if (promotion && cents !== plan.cents)
    await tx.quote.create({
      data: {
        ...promotion,
        shopId: barbershopId,
        orderId: order.id,
        standard: plan.cents,
      },
    });
  await event(
    tx,
    actor,
    "Orden " + order.id + " · " + plan.name + " · " + pen(cents),
    barbershopId,
  );
}
export function nextPeriod(
  s: Pick<Subscription, "trial" | "endsAt" | "cents">,
  price: number,
  now: Date,
) {
  // Trial time is free. Convert unused prepaid time proportionally when changing price.
  const remaining = Math.max(0, s.endsAt.getTime() - now.getTime());
  const credit = s.trial
    ? remaining
    : Math.floor((remaining * s.cents) / price);
  const result = addMonths(new Date(now.getTime() + credit), 1);
  if (!Number.isFinite(result.getTime()) || result > addMonths(now, 120))
    throw new Rule("Revisa el crédito y los precios del cambio de plan.");
  return result;
}
export async function balance(tx: Tx, barbershopId: string) {
  return (
    (
      await tx.subscriptionCredit.aggregate({
        where: { barbershopId },
        _sum: { cents: true },
      })
    )._sum.cents ?? 0
  );
}

export function eligible(s: Subscription, b: BillingOrder, now: Date) {
  return (
    !s.cancelAtEnd &&
    !s.suspended &&
    b.state === "OPEN" &&
    s.barbershopId === b.barbershopId &&
    s.planId === b.planId &&
    s.autoCents === b.cents &&
    s.seats === b.seats &&
    s.endsAt.getTime() <= now.getTime() + 86400000
  );
}

// All callers hold the shop row lock until the credit and period are committed.
export async function spend(
  tx: Tx,
  sub: Subscription,
  bill: BillingOrder,
  actor: string,
) {
  const barbershopId = sub.barbershopId;
  if (
    bill.state !== "OPEN" ||
    bill.barbershopId !== barbershopId ||
    sub.suspended ||
    sub.cancelAtEnd
  )
    throw new Rule("Orden no disponible.");
  if ((await balance(tx, barbershopId)) < bill.cents)
    throw new Rule("Saldo insuficiente.");
  const reference = "BT-" + bill.id.toUpperCase();
  await settle(tx, sub, bill, reference, actor);
  await tx.subscriptionCredit.create({
    data: { barbershopId, cents: -bill.cents, reference },
  });
}

export async function renewals() {
  const rows = await prisma.subscription.findMany({
    where: {
      endsAt: { lte: addDays(new Date(), 5) },
      suspended: false,
      cancelAtEnd: false,
    },
  });
  let created = 0;
  for (const row of rows) {
    const barbershopId = row.barbershopId;
    try {
      const issued = await prisma.$transaction(async (tx) => {
        await lockShop(tx, barbershopId);
        const s = await tx.subscription.findUniqueOrThrow({
          where: { barbershopId },
        });
        if (s.suspended || s.cancelAtEnd || s.endsAt > addDays(new Date(), 5))
          return;
        const pending = () =>
          tx.billingOrder.findFirst({
            where: { barbershopId, state: { in: ["OPEN", "REVIEW"] } },
          });
        let bill = await pending();
        const issued = !bill;
        if (
          !bill ||
          (bill.state === "OPEN" &&
            (await tx.quote.count({
              where: { orderId: bill.id, until: { lte: new Date() } },
            })))
        ) {
          await offer(tx, barbershopId, s.planId, "Sistema");
          bill = await pending();
        }
        if (
          bill &&
          eligible(s, bill, new Date()) &&
          (await balance(tx, barbershopId)) >= bill.cents
        ) {
          await spend(tx, s, bill, "Renovación automática");
          return { issued, paid: true };
        }
        return { issued, paid: false };
      });
      if (issued?.issued) created++;
      if (issued?.issued && !issued.paid) {
        const { sendMail, mailOn } = await import("./mail");
        if (mailOn() && process.env.BT_RENEWAL_MAIL === "on") {
          const owner = await prisma.user.findFirst({
            where: { barbershopId, role: "OWNER" },
            select: { email: true },
          });
          if (owner)
            await sendMail(
              owner.email,
              "Orden de renovación de BarberiaTec",
              "Tienes una orden pendiente. Consulta el importe y la fecha de vencimiento entrando en Mi suscripción desde tu panel. No se ha efectuado ningún cargo.",
            ).catch(() => console.error("Aviso de renovación no entregado."));
        }
      }
    } catch (e) {
      if (!(e instanceof Rule)) throw e;
      console.warn("Revisar renovación", barbershopId, e.message);
    }
  }
  return created;
}

export async function settle(
  tx: Tx,
  sub: Subscription,
  bill: BillingOrder,
  receipt: string,
  actor: string,
) {
  const barbershopId = sub.barbershopId;
  const where = { barbershopId };
  if (
    bill.barbershopId !== barbershopId ||
    sub.suspended ||
    sub.cancelAtEnd ||
    !["OPEN", "REVIEW"].includes(bill.state)
  )
    throw new Rule("Orden no disponible.");
  await checkSeats(tx, barbershopId, bill.seats);
  await serial(tx);
  const paidAt = new Date(),
    endsAt = nextPeriod(sub, bill.cents, paidAt);
  if (
    bill.state === "OPEN" &&
    (await tx.quote.count({
      where: { orderId: bill.id, until: { lte: paidAt } },
    }))
  )
    throw new Rule("La oferta caducó. Solicita otra orden.");
  await benefits(tx, barbershopId, bill.id, paidAt);
  await tx.billingOrder.update({
    where: { id: bill.id },
    data: { state: "PAID", paidAt, receipt },
  });
  await tx.subscription.update({
    where,
    data: {
      planId: bill.planId,
      cents: bill.cents,
      seats: bill.seats,
      autoCents:
        sub.planId === bill.planId &&
        sub.seats === bill.seats &&
        sub.autoCents === bill.cents
          ? sub.autoCents
          : null,
      trial: false,
      cancelAtEnd: false,
      endsAt,
    },
  });
  await event(
    tx,
    actor,
    "Pago verificado · " +
      bill.planName +
      " · " +
      pen(bill.cents) +
      " · " +
      bill.id,
    barbershopId,
  );
}

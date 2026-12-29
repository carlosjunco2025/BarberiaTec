import type { Prisma } from "@prisma/client";
import { addMonths, addDays } from "date-fns";
import { version } from "./access";
type Tx = Prisma.TransactionClient;
export const serial = (tx: Tx) =>
  tx.$executeRaw`SELECT pg_advisory_xact_lock(724674)`;
export async function campaign(tx: Tx) {
  const [c, paid] = await Promise.all([
    tx.campaign.findFirst({ orderBy: { createdAt: "desc" } }),
    tx.founder.count(),
  ]);
  return {
    c,
    paid,
    live: !!c?.enabled && c.ends > new Date() && paid < c.limit,
    left: Math.max(0, (c?.limit ?? 50) - paid),
  };
}
async function identity(tx: Tx, shopId: string) {
  const owner = await tx.user.findFirst({
    where: { barbershopId: shopId, role: "OWNER" },
    orderBy: { createdAt: "asc" },
    select: { email: true },
  });
  return owner ? version(owner.email.trim().toLowerCase()) : null;
}
export async function deal(tx: Tx, shopId: string) {
  const now = new Date();
  const found = await tx.founder.findUnique({ where: { shopId } });
  if (found) {
    const sub = await tx.subscription.findUnique({
      where: { barbershopId: shopId },
      select: { endsAt: true },
    });
    return found.until > now && (!sub || sub.endsAt < found.until)
      ? { discount: found.discount, until: found.until, owner: null }
      : null;
  }
  const { live, c, left } = await campaign(tx);
  if (
    !live ||
    !c ||
    (await tx.billingOrder.count({
      where: { barbershopId: shopId, state: "PAID" },
    }))
  )
    return null;
  const owner = await identity(tx, shopId);
  if (!owner || (await tx.founder.count({ where: { owner } }))) return null;
  const active = await reserved(tx, shopId);
  if (active.length >= left || active.some((q) => q.owner === owner))
    return null;
  return {
    discount: c.discount,
    until: new Date(Math.min(+c.ends, +addDays(now, 1))),
    owner,
  };
}
export async function reserved(tx: Tx, shopId?: string) {
  const now = new Date();
  const quotes = await tx.quote.findMany({
    where: {
      owner: { not: null },
      ...(shopId ? { shopId: { not: shopId } } : {}),
    },
    select: { orderId: true, until: true, owner: true },
  });
  const open = await tx.billingOrder.findMany({
    where: {
      id: { in: quotes.map((q) => q.orderId) },
      state: { in: ["OPEN", "REVIEW"] },
    },
    select: { id: true, state: true },
  });
  const active = quotes.filter((q) =>
    open.some(
      (b) => b.id === q.orderId && (b.state === "REVIEW" || q.until > now),
    ),
  );
  return active;
}
export function rate(standard: number, d: { discount: number } | null) {
  const amount = d ? Math.round(d.discount * (standard >= 7900 ? 1.5 : 1)) : 0;
  return amount < standard ? standard - amount : standard;
}
export async function benefits(
  tx: Tx,
  shopId: string,
  orderId: string,
  paidAt: Date,
) {
  await serial(tx);
  const quote = await tx.quote.findUnique({ where: { orderId } });
  if (quote?.owner)
    await tx.founder.create({
      data: {
        shopId,
        owner: quote.owner,
        starts: paidAt,
        until: addMonths(paidAt, 12),
        discount: quote.discount,
      },
    });
  const a = await tx.activation.findUnique({ where: { barbershopId: shopId } });
  const inviter = a?.referredBy;
  if (
    !inviter ||
    inviter === shopId ||
    (await tx.billingOrder.count({
      where: { barbershopId: shopId, state: "PAID" },
    }))
  )
    return;
  const sub = await tx.subscription.findUnique({
    where: { barbershopId: inviter },
  });
  if (
    !sub ||
    sub.suspended ||
    sub.endsAt <= paidAt ||
    sub.cancelAtEnd ||
    (await tx.reward.count({ where: { inviter } })) >= 10
  )
    return;
  const [who, ref, other, shops] = await Promise.all([
    identity(tx, shopId),
    identity(tx, inviter),
    tx.activation.findUnique({ where: { barbershopId: inviter } }),
    tx.barbershop.findMany({
      where: { id: { in: [inviter, shopId] } },
      select: { whatsapp: true },
    }),
  ]);
  const phones = shops.map((s) =>
    s.whatsapp?.replace(/\D/g, "").replace(/^51(9\d{8})$/, "$1"),
  );
  if (
    !who ||
    !ref ||
    who === ref ||
    other?.referredBy === shopId ||
    (phones[0] && phones[0] === phones[1])
  )
    return;
  await tx.reward.create({ data: { invited: shopId, inviter, days: 15 } });
  await tx.subscription.update({
    where: { barbershopId: inviter },
    data: { endsAt: addDays(sub.endsAt, 15) },
  });
}

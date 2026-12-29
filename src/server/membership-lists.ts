import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { balance } from "@/lib/memberships";
import { pageResult, type ListQuery } from "./pagination";

export async function listMemberships(barbershopId: string, query: ListQuery) {
  const now = new Date();
  const scope = { customer: { barbershopId }, plan: { barbershopId } };
  const where: Prisma.MemberPassWhereInput = { ...scope, ...(query.q ? { OR: [
    { customer: { name: { contains: query.q, mode: "insensitive" } } },
    { customer: { whatsapp: { contains: query.q } } },
    { plan: { name: { contains: query.q, mode: "insensitive" } } },
  ] } : {}) };
  const [total, passes, active, expiringIn7Days, totalUses] = await prisma.$transaction([
    prisma.memberPass.count({ where }),
    prisma.memberPass.findMany({ where, skip: (query.page - 1) * query.limit, take: query.limit,
      orderBy: [{ endsAt: "desc" }, { id: "asc" }],
      select: { id: true, customerId: true, startsAt: true, endsAt: true, months: true,
        customer: { select: { name: true } },
        plan: { select: { id: true, name: true, allowance: true, services: true } },
        _count: { select: { payments: true, uses: true } } },
    }),
    prisma.memberPass.count({ where: { ...scope, startsAt: { lte: now }, endsAt: { gt: now } } }),
    prisma.memberPass.count({ where: { ...scope, startsAt: { lte: now },
      endsAt: { gt: now, lte: new Date(+now + 7 * 86400000) } } }),
    prisma.passUsage.count({ where: { pass: scope } }),
  ], { isolationLevel: "RepeatableRead" });
  const balances = passes.map((pass) => balance({ ...pass, uses: [] }, now));
  const current = passes.flatMap((pass, index) =>
    balances[index].available ? [{ passId: pass.id, cycle: balances[index].cycle }] : []);
  const usage = current.length ? await prisma.passUsage.groupBy({
    by: ["passId", "cycle"], where: { OR: current }, _count: { _all: true },
  }) : [];
  const counts = new Map(usage.map((u) => [u.passId + ":" + u.cycle, u._count._all]));
  const items = passes.map((pass, index) => {
    const b = balances[index];
    const used = counts.get(pass.id + ":" + b.cycle) ?? 0;
    return { ...pass, balance: { cycle: b.cycle, used, allowance: b.allowance, until: b.until,
      available: b.available && (!b.allowance || used < b.allowance) } };
  });
  return { ...pageResult(items, query, total), stats: { active, expiringIn7Days, totalUses } };
}

export async function membershipMovements(barbershopId: string, id: string, tipo: "pagos" | "usos", query: ListQuery) {
  const pass = await prisma.memberPass.findFirst({ where: { id, customer: { barbershopId }, plan: { barbershopId } }, select: { id: true } });
  if (!pass) return null;
  const skip = (query.page - 1) * query.limit;
  if (tipo === "pagos") {
    const [total, items] = await prisma.$transaction([
      prisma.passPayment.count({ where: { passId: id } }),
      prisma.passPayment.findMany({ where: { passId: id }, skip, take: query.limit,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        select: { id: true, amount: true, months: true, method: true, createdAt: true } }),
    ], { isolationLevel: "RepeatableRead" });
    return pageResult(items, query, total);
  }
  const [total, items] = await prisma.$transaction([
    prisma.passUsage.count({ where: { passId: id } }),
    prisma.passUsage.findMany({ where: { passId: id }, skip, take: query.limit,
      orderBy: [{ createdAt: "desc" }, { appointmentId: "desc" }],
      select: { appointmentId: true, cycle: true, covered: true, createdAt: true } }),
  ], { isolationLevel: "RepeatableRead" });
  return pageResult(items, query, total);
}

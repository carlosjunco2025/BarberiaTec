import { prisma } from "@/lib/prisma";
import { pageResult, type ListQuery } from "./pagination";

export async function listCustomers(barbershopId: string, query: ListQuery) {
  const { page, limit, q } = query;
  const where = { barbershopId, ...(q ? { OR: [
    { name: { contains: q, mode: "insensitive" as const } },
    { whatsapp: { contains: q } },
  ] } : {}) };
  const [total, items] = await prisma.$transaction([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where, skip: (page - 1) * limit, take: limit,
      orderBy: [{ name: "asc" }, { id: "asc" }],
      select: {
        id: true, name: true, whatsapp: true, notes: true, preferences: true,
        loyalty: { select: { level: true, points: true } },
        _count: { select: { appointments: { where: { barbershopId, status: "COMPLETED" } } } },
      },
    }),
  ], { isolationLevel: "RepeatableRead" });
  return pageResult(items.map(({ _count, ...customer }) => ({
    ...customer, completedVisits: _count.appointments,
  })), query, total);
}

export async function customerHistory(barbershopId: string, id: string, query: ListQuery) {
  const customer = await prisma.customer.findFirst({ where: { id, barbershopId }, select: { id: true } });
  if (!customer) return null;
  const where = { barbershopId, customerId: id };
  const [total, rows] = await prisma.$transaction([
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({
      where, skip: (query.page - 1) * query.limit, take: query.limit,
      orderBy: [{ startAt: "desc" }, { id: "desc" }],
      select: {
        id: true, startAt: true, status: true, priceFinal: true, ticket: true,
        service: { select: { name: true } }, barber: { select: { displayName: true } },
        loyaltyEntry: { select: { earned: true, spent: true, balance: true,
          promotion: { select: { code: true } } } },
      },
    }),
  ], { isolationLevel: "RepeatableRead" });
  return pageResult(rows.map(({ ticket, priceFinal, ...row }) => {
    const total = ticket && typeof ticket === "object" && !Array.isArray(ticket) &&
      typeof ticket.total === "number" ? ticket.total : Math.round(Number(priceFinal) * 100);
    return { ...row, totalCents: total };
  }), query, total);
}

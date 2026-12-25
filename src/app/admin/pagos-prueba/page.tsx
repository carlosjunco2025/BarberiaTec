import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { loopback } from "@/server/guard";
import { available } from "@/server/peru-test";
import { notFound } from "next/navigation";
import Lab from "./Lab";
import "./lab.css";
export default async function Page() {
  const account = await requireAdmin();
  if (!loopback() || account?.role !== "OWNER") notFound();
  const barbershopId = account.barbershopId;
  const [sub, services] = await Promise.all([
    prisma.subscription.findUnique({
      where: { barbershopId },
      include: { plan: true },
    }),
    prisma.service.findMany({
      where: { barbershopId, visible: true, price: { gte: 1 } },
      orderBy: { name: "asc" },
    }),
  ]);
  return (
    <Lab
      configured={available()}
      plan={sub ? { name: sub.plan.name, cents: sub.plan.cents } : null}
      services={services.map((s) => ({
        id: s.id,
        name: s.name,
        cents: s.price.mul(100).toNumber(),
      }))}
    />
  );
}

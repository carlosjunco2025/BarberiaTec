import { codes } from "@/lib/test-payments";
import History from "./History";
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
  const [policy, rows, sub, services] = await Promise.all([
    prisma.testPolicy.findUnique({ where: { barbershopId } }),
    prisma.testPayment.findMany({
      where: { barbershopId },
      orderBy: { createdAt: "desc" },
      include: {
        events: {
          orderBy: { createdAt: "desc" },
          select: { detail: true, createdAt: true },
        },
      },
    }),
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
    <>
      <Lab
        key={JSON.stringify(policy)}
        enabled={policy?.enabled ?? codes}
        rate={policy?.bps ?? 0}
        configured={{ ...available(), demo: false }}
        plan={sub ? { name: sub.plan.name, cents: sub.plan.cents } : null}
        services={services.map((s) => ({
          id: s.id,
          name: s.name,
          cents: s.price.mul(100).toNumber(),
        }))}
      />
      <History
        rows={rows.map((r) => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
          updatedAt: r.updatedAt.toISOString(),
          events: r.events.map((e) => ({
            ...e,
            createdAt: e.createdAt.toISOString(),
          })),
        }))}
      />
    </>
  );
}

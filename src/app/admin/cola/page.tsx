import { context } from "../common";
import { dayInLima, forecast } from "@/lib/walk";
import { prisma } from "@/lib/prisma";
import { Desk } from "@/components/Walk";
export default async function Queue() {
  const { barbershopId, owner } = await context();
  const [shop, rows] = await Promise.all([
    prisma.barbershop.findUniqueOrThrow({
      where: { id: barbershopId },
      select: {
        slug: true,
        walkInDesk: true,
        _count: { select: { services: { where: { visible: true } } } },
      },
    }),
    prisma.walkIn.findMany({
      where: { barbershopId, day: dayInLima() },
      select: {
        id: true,
        service: true,
        duration: true,
        number: true,
        state: true,
        updatedAt: true,
      },
      orderBy: { number: "asc" },
    }),
  ]);
  const chairs = shop.walkInDesk?.chairs ?? 1;
  const { waits, next } = forecast(rows, chairs);
  const base = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXTAUTH_URL ||
    ""
  ).replace(/\/$/, "");
  return (
    <Desk
      owner={owner}
      rows={rows.map(({ id, number, service, duration, state }) => ({
        id,
        number,
        service,
        duration,
        state,
        eta: waits.get(id),
      }))}
      chairs={chairs}
      next={next}
      services={shop._count.services}
      open={!!shop.walkInDesk?.open}
      link={
        shop.walkInDesk
          ? base + "/" + shop.slug + "/cola#" + shop.walkInDesk.code
          : ""
      }
    />
  );
}

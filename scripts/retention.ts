import { prisma } from "../src/lib/prisma";
import { expire, refreshQueue } from "../src/server/retention";
async function tick() {
  await expire();
  const shops = await prisma.shopAutomation.findMany({
    where: {
      recovery: true,
      shop: { subscription: { endsAt: { gt: new Date() }, suspended: false } },
    },
  });
  for (const s of shops) await refreshQueue(s.barbershopId);
}
tick()
  .catch(() => {
    console.error("No se pudo actualizar la cola de seguimiento.");
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

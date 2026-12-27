import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { enabled } from "@/server/saas";
export async function currentBarber() {
  const user = (await auth())?.user;
  if (!user?.id || user.role !== "BARBER" || !user.barbershopId) return null;
  const barbershopId = user.barbershopId;
  const barber = await prisma.barber.findFirst({
    where: {
      barbershopId,
      userId: user.id,
      active: true,
      user: { role: "BARBER", barbershopId },
    },
    select: {
      id: true,
      barbershopId: true,
      userId: true,
      displayName: true,
      commissionPercent: true,
      productPercent: true,
      barbershop: { select: { slug: true, name: true } },
    },
  });
  if (!barber) return null;
  return { ...barber, enabled: await enabled(barbershopId) };
}

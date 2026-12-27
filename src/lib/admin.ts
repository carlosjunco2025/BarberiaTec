import { enabled } from "@/server/saas";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const account = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, barbershopId: true },
  });
  if (!account) return null;
  const { role, barbershopId } = account;
  if (!["SUPER_ADMIN", "OWNER", "RECEPTION"].includes(role ?? "")) {
    return null;
  }
  if (!barbershopId || !(await enabled(barbershopId))) return null;
  return { session, role, barbershopId };
}

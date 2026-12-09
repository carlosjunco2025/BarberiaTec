import { auth } from "@/lib/auth";

export async function requireAdmin() {
  const session = await auth();
  const role = (session?.user as any)?.role;
  const barbershopId = (session?.user as any)?.barbershopId as string | null;
  if (!session?.user || !["SUPER_ADMIN", "OWNER", "RECEPTION"].includes(role)) {
    return null;
  }
  return { session, role, barbershopId };
}

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
export async function operator() {
  const s = await auth();
  if (!s?.user.id) return null;
  return prisma.user.findFirst({
    where: { id: s.user.id, role: "SUPER_ADMIN", barbershopId: null },
    select: { id: true, name: true },
  });
}
export async function checkOperator() {
  if (!(await operator())) redirect("/login");
}

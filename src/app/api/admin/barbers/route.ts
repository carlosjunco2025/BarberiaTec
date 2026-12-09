import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";

export async function GET() {
  const authz = await requireAdmin();
  if (!authz) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!authz.barbershopId) return NextResponse.json({ error: "No barbershop" }, { status: 400 });
  const barbers = await prisma.barber.findMany({
    where: { barbershopId: authz.barbershopId },
    include: { user: { select: { name: true, email: true } } },
    orderBy: { displayName: "asc" },
  });
  return NextResponse.json(barbers);
}

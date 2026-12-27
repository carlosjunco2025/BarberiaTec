import { publicAccess } from "@/server/saas";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!(await publicAccess(slug)))
    return NextResponse.json({ error: "Local no disponible" }, { status: 404 });
  const shop = await prisma.barbershop.findUnique({ where: { slug } });
  if (!shop) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const barbers = await prisma.barber.findMany({
    where: { barbershopId: shop.id, active: true },
    select: {
      id: true,
      displayName: true,
      bio: true,
      specialty: true,
      photoUrl: true,
      active: true,
      user: { select: { name: true } },
    },
    orderBy: { displayName: "asc" },
  });
  return NextResponse.json(barbers);
}

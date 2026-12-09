import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const shop = await prisma.barbershop.findUnique({ where: { slug } });
  if (!shop) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const barbers = await prisma.barber.findMany({
    where: { barbershopId: shop.id, active: true },
    include: { user: { select: { name: true } } },
    orderBy: { displayName: "asc" },
  });
  return NextResponse.json(barbers);
}

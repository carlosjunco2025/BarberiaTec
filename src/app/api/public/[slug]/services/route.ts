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
  const services = await prisma.service.findMany({
    where: { barbershopId: shop.id, visible: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(services);
}

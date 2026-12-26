import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
export async function GET() {
  const user = await requireAdmin();
  if (!user?.barbershopId) return new Response(null, { status: 403 });
  const where = { barbershopId: user.barbershopId };
  const select = { id: true, name: true, price: true };
  const [services, products] = await Promise.all([
    prisma.service.findMany({ where, select, orderBy: { name: "asc" } }),
    prisma.product.findMany({
      where: { ...where, stock: { gt: 0 } },
      select: { ...select, stock: true },
      orderBy: { name: "asc" },
    }),
  ]);
  return Response.json(
    [...services, ...products].map((i) => ({
      id: i.id,
      name: i.name,
      unit: i.price.times(100).toNumber(),
      kind: "stock" in i ? "product" : "service",
      stock: "stock" in i ? i.stock : 999,
    })),
  );
}

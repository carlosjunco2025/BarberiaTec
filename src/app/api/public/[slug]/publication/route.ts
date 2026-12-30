import { prisma } from "@/lib/prisma";
import { publicAccess } from "@/server/saas";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!(await publicAccess(slug))) return new Response(null, { status: 404 });
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    select: { site: { select: { publishedRevision: true } } },
  });
  if (!shop) return new Response(null, { status: 404 });
  return Response.json(
    { revision: shop.site?.publishedRevision ?? 0 },
    { headers: { "Cache-Control": "no-store" } },
  );
}

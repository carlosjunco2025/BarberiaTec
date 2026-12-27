import Link from "next/link";
import { publicAccess } from "@/server/saas";
import { notFound } from "next/navigation";
import { ServiceCatalog } from "@/components/public/ServiceCatalog";
import { prisma } from "@/lib/prisma";

export default async function ServiciosPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ category?: string; q?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!(await publicAccess(slug))) notFound();
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    select: { id: true, name: true },
  });
  if (!shop) notFound();
  const services = await prisma.service.findMany({
    where: { barbershopId: shop.id, visible: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const plans = await prisma.memberPlan.count({
    where: { barbershopId: shop.id, active: true },
  });
  return (
    <>
      {plans > 0 && (
        <div className="public-container pt-5">
          <Link className="public-text-link" href={"/" + slug + "/membresias"}>
            Ver membresías mensuales ↗
          </Link>
        </div>
      )}
      <ServiceCatalog
        key={JSON.stringify([slug, query.q, query.category])}
        slug={slug}
        initialCategory={query.category ?? ""}
        initialSearch={query.q ?? ""}
        services={services.map((service) => ({
          ...service,
          price: Number(service.price),
        }))}
      />
    </>
  );
}

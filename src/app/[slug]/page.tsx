import { publicAccess } from "@/server/saas";
import { notFound } from "next/navigation";
import { HomeLanding } from "@/components/public/HomeLanding";
import { prisma } from "@/lib/prisma";

export default async function BarbershopHome({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!(await publicAccess(slug))) notFound();
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    select: {
      id: true,
      slug: true,
      name: true,
      address: true,
      phone: true,
      whatsapp: true,
      mapsUrl: true,
      services: { where: { visible: true }, orderBy: { createdAt: "desc" } },
      barbers: {
        where: { active: true },
        include: { reviews: { select: { rating: true } } },
        orderBy: { displayName: "asc" },
      },
      products: {
        where: { visible: true, stock: { gt: 0 } },
        orderBy: { createdAt: "desc" },
      },
      reviews: { take: 8, orderBy: { createdAt: "desc" } },
      _count: { select: { appointments: { where: { status: "COMPLETED" } } } },
    },
  });
  if (!shop) notFound();
  const reviewStats = await prisma.review.aggregate({
    where: { barbershopId: shop.id },
    _avg: { rating: true },
  });

  return (
    <HomeLanding
      shop={{
        slug: shop.slug,
        name: shop.name,
        address: shop.address,
        phone: shop.phone,
        whatsapp: shop.whatsapp,
        mapsUrl: shop.mapsUrl,
      }}
      services={shop.services.map((service) => ({
        id: service.id,imageUrl:service.imageUrl,
        name: service.name,
        description: service.description,
        category: service.category,
        durationMin: service.durationMin,
        price: Number(service.price),
      }))}
      barbers={shop.barbers.map((barber) => ({
        id: barber.id,
        displayName: barber.displayName,
        specialty: barber.specialty,
        bio: barber.bio,
        photoUrl: barber.photoUrl,
        rating: barber.reviews.length
          ? barber.reviews.reduce((sum, review) => sum + review.rating, 0) /
            barber.reviews.length
          : null,
        reviewCount: barber.reviews.length,
      }))}
      products={shop.products.map((product) => ({
        id: product.id,
        name: product.name,
        price: Number(product.price),
        imageUrl: product.imageUrl,
      }))}
      reviews={shop.reviews.map((review) => ({
        id: review.id,
        customerName: review.customerName,
        rating: review.rating,
        comment: review.comment,
      }))}
      stats={{
        completedAppointments: shop._count.appointments,
        serviceCount: shop.services.length,
        barberCount: shop.barbers.length,
        rating: reviewStats._avg.rating,
      }}
    />
  );
}

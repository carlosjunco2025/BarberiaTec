import { publicAccess } from "@/server/saas";
import { notFound } from "next/navigation";
import { BarberDirectory } from "@/components/public/BarberDirectory";
import { prisma } from "@/lib/prisma";
import PublicationMaintenance from "@/components/public/PublicationMaintenance";
import { publicMaintenance } from "@/server/publication-mode";

export default async function BarberosPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!(await publicAccess(slug))) notFound();
  const paused = await publicMaintenance(slug);
  if (paused) return <PublicationMaintenance name={paused} slug={slug} />;
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    select: { id: true, name: true },
  });
  if (!shop) notFound();
  const barbers = await prisma.barber.findMany({
    where: { barbershopId: shop.id, active: true },
    include: { reviews: { orderBy: { createdAt: "desc" }, take: 4 } },
    orderBy: { displayName: "asc" },
  });

  return (
    <BarberDirectory
      slug={slug}
      barbers={barbers.map((barber) => ({
        id: barber.id,
        displayName: barber.displayName,
        specialty: barber.specialty,
        bio: barber.bio,
        photoUrl: barber.photoUrl,
        reviews: barber.reviews.map((review) => ({
          id: review.id,
          customerName: review.customerName,
          rating: review.rating,
          comment: review.comment,
        })),
      }))}
    />
  );
}

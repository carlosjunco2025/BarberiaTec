import { publicAccess } from "@/server/saas";
import { BookingFlow } from "@/components/public/BookingFlow";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

export default async function ReservarPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ serviceId?: string; barberId?: string }>;
}) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  if (!(await publicAccess(slug))) notFound();
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    select: { name: true, whatsapp: true,bookingPolicy:true },
  });
  if (!shop) notFound();
  return (
    <BookingFlow
      key={JSON.stringify([slug,query.serviceId,query.barberId])} slug={slug}
      shopName={shop.name} autoConfirm={shop.bookingPolicy?.autoConfirm??false}
      shopWhatsapp={shop.whatsapp}
      initialServiceId={query.serviceId ?? ""}
      initialBarberId={query.barberId ?? ""}
    />
  );
}

import { publicAccess } from "@/server/saas";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPublicHours } from "@/lib/public-hours";
import { ContactView } from "@/components/public/ContactView";
export default async function ContactoPage({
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
      name: true,
      address: true,
      phone: true,
      whatsapp: true,
      mapsUrl: true,
      instagram: true,
      facebook: true,
    },
  });
  if (!shop) notFound();
  const hours = await getPublicHours(shop.id);
  return <ContactView shop={{...shop,slug}} hours={hours} />;
}

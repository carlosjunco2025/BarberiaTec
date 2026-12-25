import "./atelier.css";
import { publicAccess } from "@/server/saas";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicChrome } from "@/components/public/PublicChrome";
import { prisma } from "@/lib/prisma";
import { getPublicHours } from "@/lib/public-hours";

type Props = {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
};

async function getShop(slug: string) {
  if (!(await publicAccess(slug))) notFound();
  return prisma.barbershop.findUnique({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      logoUrl: true,
      primaryColor: true,
      address: true,
      phone: true,
      whatsapp: true,
      instagram: true,
      facebook: true,
      mapsUrl: true,
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const shop = await getShop(slug);
  if (!shop) return { title: "Barbería no encontrada" };

  return {
    title: {
      default: `${shop.name} | Barbería`,
      template: `%s | ${shop.name}`,
    },
    description: `Reserva tu próximo corte en ${shop.name}. Servicios de barbería, equipo profesional y atención personalizada.`,
    openGraph: {
      title: shop.name,
      description: `Descubre los servicios y reserva tu cita en ${shop.name}.`,
      type: "website",
      ...(shop.logoUrl ? { images: [shop.logoUrl] } : {}),
    },
    icons: shop.logoUrl ? { icon: shop.logoUrl } : undefined,
  };
}

export default async function PublicLayout({ children, params }: Props) {
  const { slug } = await params;
  const shop = await getShop(slug);
  if (!shop) notFound();
  const hours = await getPublicHours(shop.id);

  return (
    <PublicChrome
      shop={{
        ...shop,
        primaryColor: /^#[\da-f]{6}$/i.test(shop.primaryColor)
          ? shop.primaryColor
          : "#D4A853",
        todayHours: hours.todayLabel,
        weeklyHours: hours.weekly,
      }}
    >
      {children}
    </PublicChrome>
  );
}

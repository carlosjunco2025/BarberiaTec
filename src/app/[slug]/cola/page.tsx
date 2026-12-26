import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Guest } from "@/components/Walk";
export const metadata = {
  title: "Turnos sin cita",
  robots: { index: false, follow: false },
};
export default async function Queue({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const shop = await prisma.barbershop.findUnique({
    where: { slug },
    select: {
      name: true,
      services: {
        where: { visible: true },
        orderBy: { name: "asc" },
        select: { id: true, name: true, durationMin: true, price: true },
      },
    },
  });
  if (!shop) notFound();
  return (
    <Guest
      slug={slug}
      name={shop.name}
      services={shop.services.map((s) => ({
        id: s.id,
        label:
          s.name + " · " + s.durationMin + " min · S/ " + s.price.toFixed(2),
      }))}
    />
  );
}

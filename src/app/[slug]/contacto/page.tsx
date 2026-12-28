import { publicAccess } from "@/server/saas";
import {
  ArrowLeft,
  ArrowUpRight,
  Camera,
  Clock3,
  Globe2,
  MapPin,
  Phone,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactForm } from "@/components/public/ContactForm";
import { MapEmbed } from "@/components/public/MapEmbed";
import { prisma } from "@/lib/prisma";
import { getPublicHours } from "@/lib/public-hours";

function socialUrl(value: string | null, network: "instagram" | "facebook") {
  if (!value) return null;
  if (value.startsWith("https://")) return value;
  return network === "instagram"
    ? `https://instagram.com/${value.replace(/^@/, "")}`
    : `https://facebook.com/${value}`;
}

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
  const whatsappNumber = shop.whatsapp?.replace(/\D/g, "");
  const instagram = socialUrl(shop.instagram, "instagram");
  const facebook = socialUrl(shop.facebook, "facebook");

  return (
    <div className="public-container min-h-[65vh] py-8 pb-16">
      <Link href={`/${slug}`} className="public-text-link text-sm">
        <ArrowLeft size={15} /> Inicio
      </Link>
      <section className="public-page-banner mt-5 border-0 bg-[radial-gradient(ellipse_at_80%_10%,#d4a85318,transparent_45%),linear-gradient(130deg,#17171a,#101012)]">
        <div className="relative max-w-2xl">
          <p className="text-[10px] font-bold uppercase tracking-[.24em] text-[var(--public-accent)]">
            Estamos para ayudarte
          </p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl">
            Hablemos de tu próximo estilo.
          </h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-[var(--public-muted)]">
            Reserva, pregunta por un servicio o cuéntanos qué estás buscando.
          </p>
        </div>
      </section>
      <div className="mt-7 grid gap-6 lg:grid-cols-[.9fr_1.1fr]">
        <div className="space-y-5">
          <div className="rounded-2xl border border-[var(--public-border)] bg-[var(--public-surface)] p-5 sm:p-7">
            <h2 className="font-display text-2xl">Encuéntranos</h2>
            <div className="mt-5 space-y-4">
              <div className="flex items-start gap-3">
                <span className="public-contact-icon">
                  <MapPin size={17} />
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--public-muted)]">
                    Dirección
                  </p>
                  <p className="mt-1 text-sm">
                    {shop.address || "Ubicación disponible al contactarnos"}
                  </p>
                  {shop.mapsUrl && (
                    <a
                      className="public-text-link mt-2 text-xs"
                      href={shop.mapsUrl}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Cómo llegar <ArrowUpRight size={13} />
                    </a>
                  )}
                </div>
              </div>
              {shop.phone && (
                <div className="flex items-start gap-3">
                  <span className="public-contact-icon">
                    <Phone size={17} />
                  </span>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-[var(--public-muted)]">
                      Teléfono
                    </p>
                    <a
                      className="mt-1 block text-sm hover:text-[var(--public-accent)]"
                      href={`tel:${shop.phone}`}
                    >
                      {shop.phone}
                    </a>
                  </div>
                </div>
              )}
              <div className="flex items-start gap-3">
                <span className="public-contact-icon">
                  <Clock3 size={17} />
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[var(--public-muted)]">
                    Horario de hoy
                  </p>
                  <p className="mt-1 text-sm">{hours.todayLabel}</p>
                </div>
              </div>
            </div>
            <div className="mt-5 border-t border-[var(--public-border)] pt-4">
              <h3 className="text-xs font-semibold">Semana</h3>
              <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-2">
                {hours.weekly.map(({ day, hours: schedule }) => (
                  <p
                    key={day}
                    className="flex justify-between gap-2 text-[10px] text-[var(--public-muted)]"
                  >
                    <span>{day}</span>
                    <span>{schedule}</span>
                  </p>
                ))}
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              {whatsappNumber && (
                <a
                  className="public-button px-4 py-2.5 text-xs"
                  href={`https://wa.me/${whatsappNumber}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  WhatsApp · {shop.whatsapp} <ArrowUpRight size={14} />
                </a>
              )}
              {instagram && (
                <a
                  className="public-ghost-button px-4 py-2.5 text-xs"
                  href={instagram}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Camera size={14} /> Instagram
                </a>
              )}
              {facebook && (
                <a
                  className="public-ghost-button px-4 py-2.5 text-xs"
                  href={facebook}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Globe2 size={14} /> Facebook
                </a>
              )}
            </div>
          </div>
          <div className="public-contact-map">
            <MapEmbed mapsUrl={shop.mapsUrl} name={shop.name} address={shop.address} />
          </div>
        </div>
        <ContactForm
          shopName={shop.name}
          whatsapp={shop.whatsapp}
          phone={shop.phone}
        />
      </div>
    </div>
  );
}

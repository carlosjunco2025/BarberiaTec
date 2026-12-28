"use client";

import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Scissors, Star, UsersRound } from "lucide-react";
import { PublicImage } from "@/components/public/PublicImage";
import { publicImages } from "@/lib/images";

type Barber = {
  id: string;
  displayName: string;
  specialty: string | null;
  bio: string | null;
  photoUrl: string | null;
  reviews: { id: string; customerName: string; rating: number; comment: string | null }[];
};

export function BarberDirectory({ slug, barbers }: { slug: string; barbers: Barber[] }) {
  return (
    <div className="public-container min-h-[65vh] py-8 pb-16">
      <Link href={`/${slug}`} className="public-text-link text-sm"><ArrowLeft size={15} /> Inicio</Link>
      <section className="public-page-banner public-barber-banner mt-5">
        <PublicImage slot={"banner-team"} src={publicImages.hero[0]} alt="" className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0c0c0e]/95 via-[#0c0c0e]/70 to-transparent" />
        <div className="relative max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[.24em] text-[var(--public-accent)]">Nuestro equipo</p><h1 className="mt-3 font-display text-4xl sm:text-5xl">Tu estilo, en buenas manos.</h1><p className="mt-4 max-w-lg text-sm leading-6 text-white/70">Conoce a las personas detrás de cada acabado, cada conversación y cada buen corte.</p></div>
      </section>
      <div className="mt-9 flex items-end justify-between gap-4"><div><h2 className="font-display text-3xl">Barberos</h2><p className="mt-2 text-sm text-[var(--public-muted)]">Profesionales con criterio y atención personalizada.</p></div><span className="text-xs text-[var(--public-muted)]">{barbers.length} profesionales</span></div>
      {barbers.length ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {barbers.map((barber) => {
            const rating = barber.reviews.length ? barber.reviews.reduce((sum, review) => sum + review.rating, 0) / barber.reviews.length : null;
            return (
              <article key={barber.id} className="public-directory-barber">
                <div className="relative"><PublicImage slot={"barber-"+barber.id} src={barber.photoUrl} initials={barber.displayName} alt={`Retrato de ${barber.displayName}`} className="h-80 w-full grayscale transition duration-500 hover:grayscale-0" /><span className="absolute inset-0 bg-gradient-to-t from-[#17171a] via-transparent to-transparent" /><div className="absolute bottom-4 left-5"><h3 className="font-display text-3xl">{barber.displayName}</h3><p className="mt-1 text-xs text-[var(--public-accent)]">{barber.specialty || "Barbero profesional"}</p></div></div>
                <div className="p-5"><p className="min-h-12 text-sm leading-6 text-[var(--public-muted)]">{barber.bio || "Técnica cuidada, atención cercana y respeto por lo que te hace único."}</p><div className="mt-4 flex items-center justify-between border-t border-[var(--public-border)] pt-4"><span className="flex items-center gap-1.5 text-xs text-[var(--public-muted)]">{rating ? <><Star size={14} fill="currentColor" className="text-[var(--public-accent)]" />{rating.toFixed(1)} · {barber.reviews.length} reseñas</> : <><UsersRound size={14} />Listo para atenderte</>}</span><Link className="public-text-link text-xs" href={`/${slug}/reservar?barberId=${barber.id}`}>Reservar <ArrowUpRight size={14} /></Link></div>
                  {barber.reviews.length > 0 && <div className="mt-4 rounded-lg border border-[var(--public-border)] bg-[#121214] p-3"><div className="mb-1 flex gap-0.5 text-[var(--public-accent)]">{Array.from({ length: 5 }).map((_, starIndex) => <Star key={starIndex} size={11} fill={starIndex < barber.reviews[0].rating ? "currentColor" : "none"} />)}</div><p className="line-clamp-2 text-xs leading-5 text-[var(--public-muted)]">{barber.reviews[0].comment || `Una gran experiencia con ${barber.displayName}.`}</p><p className="mt-2 text-[10px] text-[var(--public-cream)]">{barber.reviews[0].customerName}</p></div>}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="public-booking-empty mt-7"><Scissors size={28} className="text-[var(--public-accent)]" /><div><h2 className="font-display text-xl">El equipo está preparando su presentación.</h2><p className="mt-1 text-sm">Escríbenos y te ayudamos a encontrar un horario disponible.</p></div></div>
      )}
    </div>
  );
}

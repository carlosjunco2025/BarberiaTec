"use client";

import Image from "next/image";
import Link from "next/link";
import useEmblaCarousel from "embla-carousel-react";
import { AnimatePresence, animate, motion, useInView } from "framer-motion";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  CalendarCheck2,
  Clock3,
  MapPin,
  Plus,
  Scissors,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  UsersRound,
  WalletCards,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { publicImages } from "@/lib/images";

type Service = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  durationMin: number;
  price: number;
};
type Barber = {
  id: string;
  displayName: string;
  specialty: string | null;
  bio: string | null;
  photoUrl: string | null;
};
type Product = { id: string; name: string; price: number; imageUrl: string | null };
type Review = { id: string; customerName: string; rating: number; comment: string | null };
type Shop = {
  slug: string;
  name: string;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  mapsUrl: string | null;
};

const slides = [
  {
    eyebrow: "Una pausa para ti",
    title: "El arte de un buen corte.",
    description: "Técnica, calma y atención a cada detalle. Tu estilo empieza en la silla.",
    image: publicImages.hero[0],
  },
  {
    eyebrow: "Precisión que se nota",
    title: "El fade que habla por ti.",
    description: "Transiciones limpias, acabados definidos y un look hecho a tu medida.",
    image: publicImages.hero[1],
  },
  {
    eyebrow: "Tu momento, tu ritual",
    title: "Una experiencia VIP, sin apuro.",
    description: "Servicio personalizado, manos expertas y el espacio para salir renovado.",
    image: publicImages.hero[2],
  },
];

const categories = [
  { title: "Cortes", code: "CORTE", image: publicImages.categories.cortes, note: "Tu estilo, bien definido" },
  { title: "Barba", code: "BARBA", image: publicImages.categories.barba, note: "Perfilado con precisión" },
  { title: "Combos", code: "COMBO", image: publicImages.categories.combos, note: "El ritual completo" },
  { title: "Peinados", code: "PEINADO", image: publicImages.categories.peinados, note: "Para cada ocasión" },
  { title: "Color", code: "COLOR", image: publicImages.categories.color, note: "Un cambio con carácter" },
  { title: "Niños", code: "NINOS", image: publicImages.categories.ninos, note: "Pequeños con gran estilo" },
];

function Reveal({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 22 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function PublicImage({
  src,
  alt,
  className = "",
  sizes = "100vw",
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  const validSource = src?.startsWith("https://images.unsplash.com/") ? src : null;

  return (
    <div className={`relative overflow-hidden bg-[var(--public-surface-raised)] ${className}`}>
      {validSource && !failed ? (
        <Image
          src={validSource}
          alt={alt}
          fill
          sizes={sizes}
          className="object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-[radial-gradient(ellipse_at_55%_25%,#d4a8532b,transparent_55%),linear-gradient(145deg,#222226,#101012)] text-[var(--public-accent)]/70">
          <Scissors size={30} strokeWidth={1.2} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

function SectionHeading({
  eyebrow,
  title,
  copy,
  action,
}: {
  eyebrow: string;
  title: string;
  copy?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-5 md:mb-10 md:flex-row md:items-end md:justify-between">
      <div>
        <p className="mb-3 text-[11px] font-bold uppercase tracking-[.24em] text-[var(--public-accent)]">{eyebrow}</p>
        <h2 className="max-w-3xl font-display text-3xl leading-tight sm:text-4xl md:text-5xl">{title}</h2>
        {copy && <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--public-muted)] sm:text-base">{copy}</p>}
      </div>
      {action}
    </div>
  );
}

function CountUp({ value, suffix = "", decimals = 0 }: { value: number; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref, { once: true });
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const controls = animate(0, value, {
      duration: 1.4,
      ease: "easeOut",
      onUpdate: (latest) => setCount(decimals ? Number(latest.toFixed(decimals)) : Math.round(latest)),
    });
    return () => controls.stop();
  }, [decimals, value, visible]);

  return <span ref={ref}>{count.toFixed(decimals)}{suffix}</span>;
}

export function HomeLanding({
  shop,
  services,
  barbers,
  products,
  reviews,
  stats,
}: {
  shop: Shop;
  services: Service[];
  barbers: Barber[];
  products: Product[];
  reviews: Review[];
  stats: { completedAppointments: number; serviceCount: number; barberCount: number; rating: number | null };
}) {
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [activeSlide, setActiveSlide] = useState(0);
  const [serviceTab, setServiceTab] = useState<"popular" | "new" | "combos">("popular");
  const [quickService, setQuickService] = useState<Service | null>(null);
  const [galleryImage, setGalleryImage] = useState<string | null>(null);
  const [compare, setCompare] = useState(50);
  const [reviewIndex, setReviewIndex] = useState(0);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setActiveSlide(emblaApi.selectedScrollSnap());
    emblaApi.on("select", onSelect);
    onSelect();
    const timer = window.setInterval(() => emblaApi.scrollNext(), 6200);
    return () => {
      window.clearInterval(timer);
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  const displayedServices = serviceTab === "combos"
    ? services.filter((service) => service.category === "COMBO")
    : serviceTab === "new"
      ? services.slice(0, 4)
      : services.filter((service) => service.category !== "COMBO").slice(0, 4);
  const whatsappUrl = shop.whatsapp
    ? `https://wa.me/${shop.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hola, quisiera hacer una consulta a ${shop.name}.`)}`
    : null;
  const visibleReviews = reviews.slice(0, 4);
  const currentReview = visibleReviews[reviewIndex % Math.max(visibleReviews.length, 1)];

  return (
    <div>
      <section className="relative min-h-[650px] overflow-hidden border-b border-[var(--public-border)] sm:min-h-[690px] lg:min-h-[calc(100svh-112px)]">
        <div className="absolute inset-0 overflow-hidden" ref={emblaRef}>
          <div className="flex h-full touch-pan-y">
            {slides.map((slide, index) => (
              <div key={slide.title} className="relative min-w-0 flex-[0_0_100%]">
                <PublicImage
                  src={slide.image}
                  alt=""
                  sizes="100vw"
                  className="absolute inset-0 h-full w-full"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[#0d0d0f]/95 via-[#0d0d0f]/70 to-[#0d0d0f]/25" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e0e10]/60 via-transparent to-[#0e0e10]/10" />
                <div className="public-container relative flex min-h-[650px] items-center py-16 sm:min-h-[690px] lg:min-h-[calc(100svh-112px)]">
                  <motion.div
                    key={activeSlide === index ? `slide-${index}` : undefined}
                    initial={{ opacity: 0, y: 18 }}
                    animate={activeSlide === index ? { opacity: 1, y: 0 } : { opacity: 0, y: 0 }}
                    transition={{ duration: 0.65, delay: 0.1 }}
                    className="max-w-3xl"
                  >
                    <p className="mb-5 flex items-center gap-3 text-xs font-bold uppercase tracking-[.25em] text-[var(--public-accent)]">
                      <span className="h-px w-9 bg-[var(--public-accent)]" />{slide.eyebrow}
                    </p>
                    <h1 className="font-display text-5xl leading-[1.05] tracking-tight sm:text-6xl md:text-7xl lg:text-[88px]">
                      {slide.title}
                    </h1>
                    <p className="mt-6 max-w-xl text-base leading-7 text-white/75 sm:text-lg">{slide.description}</p>
                    <div className="mt-8 flex flex-wrap gap-3">
                      <Link href={`/${shop.slug}/reservar`} className="public-button px-6 py-3.5">
                        Reservar cita <ArrowUpRight size={17} />
                      </Link>
                      <Link href={`/${shop.slug}/servicios`} className="public-ghost-button px-6 py-3.5">
                        Ver servicios
                      </Link>
                    </div>
                    <div className="mt-12 flex items-center gap-4 text-xs text-white/65">
                      <div className="flex -space-x-2">
                        {barbers.slice(0, 3).map((barber, index) => (
                          <span key={barber.id} className="relative size-9 overflow-hidden rounded-full border-2 border-[#111]">
                            <PublicImage src={barber.photoUrl ?? publicImages.barbers[index]} alt="" className="size-full" />
                          </span>
                        ))}
                        {barbers.length === 0 && <span className="grid size-9 place-items-center rounded-full border-2 border-[#111] bg-[#29292d]"><Scissors size={15} /></span>}
                      </div>
                      <span>Un equipo que entiende tu estilo</span>
                    </div>
                  </motion.div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="absolute bottom-8 right-5 z-10 flex items-center gap-3 sm:right-10 lg:right-[max(calc((100vw-1280px)/2),40px)]">
          <button type="button" className="public-slider-arrow" onClick={scrollPrev} aria-label="Slide anterior"><ArrowLeft size={18} /></button>
          <div className="flex gap-2" aria-label="Seleccionar slide">
            {slides.map((slide, index) => (
              <button
                type="button"
                key={slide.title}
                onClick={() => emblaApi?.scrollTo(index)}
                className={`public-slider-dot ${activeSlide === index ? "public-slider-dot-active" : ""}`}
                aria-label={`Mostrar slide ${index + 1}`}
                aria-current={activeSlide === index}
              />
            ))}
          </div>
          <button type="button" className="public-slider-arrow" onClick={scrollNext} aria-label="Siguiente slide"><ArrowRight size={18} /></button>
        </div>
        <a href="#beneficios" className="absolute bottom-9 left-6 z-10 hidden items-center gap-2 text-[10px] uppercase tracking-[.2em] text-white/60 lg:flex">
          Descubre <ArrowDown size={14} />
        </a>
      </section>

      <section id="beneficios" className="border-b border-[var(--public-border)] bg-[#121214]">
        <div className="public-container grid grid-cols-2 divide-x divide-y divide-[var(--public-border)] sm:grid-cols-4 sm:divide-y-0">
          {[
            { icon: CalendarCheck2, title: "Reserva online", detail: "A cualquier hora" },
            { icon: WalletCards, title: "Yape y Plin", detail: "Pagos a tu manera" },
            { icon: Award, title: "Manos expertas", detail: "Atención profesional" },
            { icon: ShieldCheck, title: "Hecho para ti", detail: "Cuidamos los detalles" },
          ].map(({ icon: Icon, title, detail }) => (
            <div key={title} className="flex items-center gap-3 px-3 py-5 sm:justify-center sm:px-5 sm:py-7">
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-[var(--public-accent)]/25 bg-[var(--public-accent)]/10 text-[var(--public-accent)]"><Icon size={18} /></span>
              <span><span className="block text-xs font-semibold sm:text-sm">{title}</span><span className="mt-1 block text-[10px] text-[var(--public-muted)] sm:text-xs">{detail}</span></span>
            </div>
          ))}
        </div>
      </section>

      <section className="public-container py-16 md:py-24">
        <Reveal>
          <SectionHeading
            eyebrow="Encuentra tu look"
            title="Cada estilo tiene su espacio."
            copy="Elige el servicio que mejor acompaña tu forma de ser."
            action={<Link href={`/${shop.slug}/servicios`} className="public-text-link">Explorar servicios <ArrowUpRight size={16} /></Link>}
          />
        </Reveal>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {categories.map((category, index) => (
            <Reveal key={category.code}>
              <Link
                href={`/${shop.slug}/servicios?category=${category.code}`}
                className={`public-category-card group ${index === 0 ? "row-span-2 min-h-[340px] sm:min-h-[450px]" : "min-h-[164px] sm:min-h-[215px]"}`}
              >
                <PublicImage src={category.image} alt="" className="absolute inset-0 size-full transition-transform duration-700 group-hover:scale-105" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-black/5" />
                <span className="absolute bottom-4 left-4 right-3 sm:bottom-6 sm:left-6">
                  <span className="block font-display text-xl sm:text-3xl">{category.title}</span>
                  <span className="mt-1 block text-[10px] text-white/70 sm:text-xs">{category.note}</span>
                </span>
                <span className="absolute right-4 top-4 grid size-8 place-items-center rounded-full border border-white/35 bg-black/20 text-white transition group-hover:border-[var(--public-accent)] group-hover:bg-[var(--public-accent)] group-hover:text-black"><ArrowUpRight size={15} /></span>
              </Link>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-[#121214] py-16 md:py-24">
        <div className="public-container">
          <Reveal>
            <SectionHeading
              eyebrow="La selección del barbero"
              title="Servicios para salir distinto."
              copy="Técnica actual, buen trato y resultados que se sienten tuyos."
              action={<Link href={`/${shop.slug}/servicios`} className="public-text-link">Ver carta completa <ArrowUpRight size={16} /></Link>}
            />
          </Reveal>
          <div className="mb-7 flex flex-wrap gap-2">
            {[
              ["popular", "Populares"],
              ["new", "Novedades"],
              ["combos", "Combos"],
            ].map(([key, label]) => (
              <button key={key} type="button" onClick={() => setServiceTab(key as typeof serviceTab)} className={`public-chip ${serviceTab === key ? "public-chip-active" : ""}`}>{label}</button>
            ))}
          </div>
          {displayedServices.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {displayedServices.map((service, index) => (
                <Reveal key={service.id}>
                  <article className="public-service-card group">
                    <div className="relative">
                      <PublicImage src={publicImages.services[index % publicImages.services.length]} alt={`Servicio ${service.name}`} className="h-52 w-full transition-transform duration-700 group-hover:scale-105" />
                      <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-black/55 px-3 py-1 text-[10px] uppercase tracking-wider text-[var(--public-accent)] backdrop-blur">{service.category.toLowerCase()}</span>
                      <button type="button" onClick={() => setQuickService(service)} className="public-quick-view">Vista rápida</button>
                    </div>
                    <div className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-display text-xl">{service.name}</h3>
                        <span className="shrink-0 text-sm font-semibold text-[var(--public-accent)]">S/ {service.price.toFixed(2)}</span>
                      </div>
                      <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-[var(--public-muted)]">{service.description || "Un servicio personalizado, pensado para que salgas con tu mejor versión."}</p>
                      <div className="mt-4 flex items-center justify-between border-t border-[var(--public-border)] pt-4">
                        <span className="flex items-center gap-1.5 text-xs text-[var(--public-muted)]"><Clock3 size={14} />{service.durationMin} min</span>
                        <Link className="public-text-link text-xs" href={`/${shop.slug}/reservar?serviceId=${service.id}`}>Reservar <ArrowUpRight size={14} /></Link>
                      </div>
                    </div>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="public-empty-card">
              <Scissors size={30} className="text-[var(--public-accent)]" />
              <div><h3 className="font-display text-xl">Tu siguiente gran corte empieza aquí.</h3><p className="mt-1 text-sm text-[var(--public-muted)]">Estamos preparando la carta de servicios. Escríbenos y te ayudamos a elegir.</p></div>
              {whatsappUrl && <a className="public-button shrink-0 px-4 py-2.5 text-sm" href={whatsappUrl} target="_blank" rel="noreferrer">Consultar</a>}
            </div>
          )}
        </div>
      </section>

      <section className="public-container py-16 md:py-20">
        <div className="grid grid-cols-2 gap-y-8 rounded-2xl border border-[var(--public-border)] bg-[var(--public-surface)] p-6 sm:grid-cols-4 sm:p-10">
          {[
            { value: stats.completedAppointments, suffix: "+", label: "Citas completadas", icon: CalendarCheck2, decimals: 0 },
            { value: stats.barberCount, suffix: "", label: "Barberos activos", icon: UsersRound, decimals: 0 },
            { value: stats.serviceCount, suffix: "", label: "Servicios disponibles", icon: Scissors, decimals: 0 },
            { value: stats.rating ?? 0, suffix: stats.rating ? "/5" : "", label: stats.rating ? "Promedio de reseñas" : "Reseñas por llegar", icon: Star, decimals: stats.rating ? 1 : 0 },
          ].map(({ value, suffix, label, icon: Icon, decimals }) => (
            <div key={label} className="text-center">
              <Icon size={19} className="mx-auto mb-3 text-[var(--public-accent)]" />
              <p className="font-display text-3xl sm:text-4xl"><CountUp value={value} suffix={suffix} decimals={decimals} /></p>
              <p className="mt-2 text-[10px] text-[var(--public-muted)] sm:text-xs">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-[#121214] py-16 md:py-24">
        <div className="public-container">
          <Reveal>
            <SectionHeading
              eyebrow="El equipo"
              title="Buenas manos. Mejor conversación."
              copy="Profesionales con criterio, experiencia y atención a tu medida."
              action={<Link href={`/${shop.slug}/barberos`} className="public-text-link">Conocer al equipo <ArrowUpRight size={16} /></Link>}
            />
          </Reveal>
          {barbers.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {barbers.slice(0, 4).map((barber, index) => (
                <Reveal key={barber.id}>
                  <article className="public-barber-card group">
                    <div className="relative">
                      <PublicImage src={barber.photoUrl ?? publicImages.barbers[index % publicImages.barbers.length]} alt={`Retrato de ${barber.displayName}`} className="h-72 w-full grayscale transition duration-500 group-hover:grayscale-0 sm:h-80" />
                      <span className="absolute inset-0 bg-gradient-to-t from-[#121214] via-transparent to-transparent" />
                      <div className="absolute bottom-4 left-4">
                        <p className="font-display text-2xl">{barber.displayName}</p>
                        <p className="mt-1 text-xs text-[var(--public-accent)]">{barber.specialty || "Barbero profesional"}</p>
                      </div>
                    </div>
                    <p className="line-clamp-2 min-h-10 px-4 pt-3 text-xs leading-5 text-[var(--public-muted)]">{barber.bio || "Atención cercana, técnica cuidada y respeto por tu estilo."}</p>
                    <Link href={`/${shop.slug}/reservar?barberId=${barber.id}`} className="public-text-link mx-4 mb-4 mt-4 border-t border-[var(--public-border)] pt-4 text-xs">Reservar con {barber.displayName} <ArrowUpRight size={14} /></Link>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="public-empty-card"><UsersRound size={28} className="text-[var(--public-accent)]" /><div><h3 className="font-display text-xl">Estamos formando un equipo a tu altura.</h3><p className="mt-1 text-sm text-[var(--public-muted)]">Consulta disponibilidad y te ayudaremos a reservar.</p></div></div>
          )}
        </div>
      </section>

      <section id="galeria" className="public-container py-16 md:py-24">
        <Reveal>
          <SectionHeading eyebrow="El detalle importa" title="Un vistazo al oficio." copy="Texturas, líneas y acabados creados con paciencia." />
        </Reveal>
        <div className="grid gap-4 lg:grid-cols-[1.1fr_.9fr]">
          <div className="relative min-h-[320px] overflow-hidden rounded-2xl border border-[var(--public-border)] sm:min-h-[450px]">
            <PublicImage src={publicImages.gallery[0]} alt="Textura de un corte barber" className="absolute inset-0 size-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
            <span className="absolute bottom-5 left-5 text-xs uppercase tracking-[.2em] text-white/75">Textura · técnica · carácter</span>
            <span className="absolute right-5 top-5 rounded-full border border-white/20 bg-black/30 px-3 py-1 text-[10px] text-white/80">Nuestro trabajo, sin filtros</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {publicImages.gallery.slice(1, 5).map((image, index) => (
              <button key={image} type="button" className="group relative min-h-[150px] overflow-hidden rounded-xl border border-[var(--public-border)] sm:min-h-[218px]" onClick={() => setGalleryImage(image)} aria-label={`Ampliar trabajo ${index + 1}`}>
                <PublicImage src={image} alt={`Trabajo de barbería ${index + 1}`} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-black/0 transition group-hover:bg-black/20" />
                <span className="absolute bottom-3 right-3 grid size-8 place-items-center rounded-full bg-black/40 text-white"><Plus size={16} /></span>
              </button>
            ))}
          </div>
        </div>
        <div className="public-compare mt-4">
          <PublicImage src={publicImages.gallery[1]} alt="Referencia de estilo clásico" className="absolute inset-0 size-full" />
          <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - compare}% 0 0)` }}>
            <PublicImage src={publicImages.gallery[3]} alt="Referencia de estilo fade" className="absolute inset-0 size-full" />
          </div>
          <span className="public-compare-label left-4">Fade</span>
          <span className="public-compare-label right-4">Clásico</span>
          <span className="public-compare-handle" style={{ left: `${compare}%` }}><span /></span>
          <label className="sr-only" htmlFor="style-comparison">Desliza para comparar dos referencias de estilo</label>
          <input
            id="style-comparison"
            className="public-compare-range"
            type="range"
            min="5"
            max="95"
            value={compare}
            onChange={(event) => setCompare(Number(event.target.value))}
          />
        </div>
      </section>

      <section className="bg-[#121214] py-16 md:py-24">
        <div className="public-container">
          <Reveal>
            <SectionHeading eyebrow="En casa también" title="Buenos hábitos, buen estilo." copy="Pequeños esenciales para mantener el corte y cuidar tu rutina." action={<Link href={`/${shop.slug}/productos`} className="public-text-link">Ver productos <ArrowUpRight size={16} /></Link>} />
          </Reveal>
          {products.length > 0 ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
              {products.slice(0, 4).map((product, index) => (
                <Reveal key={product.id}>
                  <Link href={`/${shop.slug}/productos/${product.id}`} className="public-product-card group block">
                    <div className="relative">
                      <PublicImage src={product.imageUrl ?? publicImages.products[index % publicImages.products.length]} alt={product.name} className="h-44 w-full transition-transform duration-500 group-hover:scale-105 sm:h-60" />
                      <span className="absolute right-3 top-3 grid size-9 place-items-center rounded-full bg-[var(--public-accent)] text-[#111]"><ShoppingBag size={16} /></span>
                    </div>
                    <div className="p-4">
                      <h3 className="line-clamp-1 text-sm font-semibold">{product.name}</h3>
                      <p className="mt-2 text-sm text-[var(--public-accent)]">S/ {product.price.toFixed(2)}</p>
                    </div>
                  </Link>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="public-empty-card"><ShoppingBag size={28} className="text-[var(--public-accent)]" /><div><h3 className="font-display text-xl">Pronto, tus esenciales favoritos.</h3><p className="mt-1 text-sm text-[var(--public-muted)]">Por ahora puedes consultarnos en tienda sobre nuestros productos de cuidado.</p></div>{whatsappUrl && <a className="public-button shrink-0 px-4 py-2.5 text-sm" href={whatsappUrl} target="_blank" rel="noreferrer">Consultar</a>}</div>
          )}
        </div>
      </section>

      <section className="public-container py-16 md:py-24">
        <Reveal><SectionHeading eyebrow="Así de simple" title="Tres pasos. Un gran resultado." /></Reveal>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { n: "01", icon: Scissors, title: "Elige", text: "Encuentra el servicio y el profesional que van contigo." },
            { n: "02", icon: CalendarCheck2, title: "Reserva", text: "Escoge un horario disponible y confirma tus datos." },
            { n: "03", icon: Sparkles, title: "Luce increíble", text: "Llega a tu cita. Del acabado nos encargamos nosotros." },
          ].map(({ n, icon: Icon, title, text }) => (
            <Reveal key={n}>
              <div className="public-process-card">
                <span className="text-xs font-bold tracking-[.2em] text-[var(--public-accent)]">{n}</span>
                <Icon size={25} className="mt-6 text-[var(--public-accent)]" />
                <h3 className="mt-4 font-display text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[var(--public-muted)]">{text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="bg-[#121214] py-16 md:py-24">
        <div className="public-container">
          <Reveal><SectionHeading eyebrow="Lo que se siente" title="La experiencia se construye contigo." /></Reveal>
          {currentReview ? (
            <div className="public-review-card">
              <div className="flex items-center gap-1 text-[var(--public-accent)]" aria-label={`${currentReview.rating} de 5 estrellas`}>
                {Array.from({ length: 5 }).map((_, index) => <Star key={index} size={15} fill={index < currentReview.rating ? "currentColor" : "none"} />)}
              </div>
              <p className="mt-6 max-w-3xl font-display text-2xl leading-relaxed sm:text-3xl">“{currentReview.comment || "Una atención cercana y un resultado que superó mis expectativas."}”</p>
              <div className="mt-7 flex items-center justify-between gap-4">
                <div><p className="text-sm font-semibold">{currentReview.customerName}</p><p className="mt-1 text-xs text-[var(--public-muted)]">Cliente de {shop.name}</p></div>
                {visibleReviews.length > 1 && <div className="flex gap-2"><button type="button" className="public-slider-arrow" onClick={() => setReviewIndex((index) => (index + visibleReviews.length - 1) % visibleReviews.length)} aria-label="Reseña anterior"><ArrowLeft size={17} /></button><button type="button" className="public-slider-arrow" onClick={() => setReviewIndex((index) => (index + 1) % visibleReviews.length)} aria-label="Siguiente reseña"><ArrowRight size={17} /></button></div>}
              </div>
            </div>
          ) : (
            <div className="public-review-card"><div className="flex gap-1 text-[var(--public-accent)]">{Array.from({ length: 5 }).map((_, index) => <Star key={index} size={15} />)}</div><p className="mt-5 font-display text-2xl">Tu experiencia también puede ser la próxima recomendación.</p><p className="mt-3 text-sm text-[var(--public-muted)]">Ven a conocernos y cuéntanos qué te pareció.</p></div>
          )}
        </div>
      </section>

      <section className="overflow-hidden border-y border-[var(--public-border)] py-8">
        <p className="mb-6 text-center text-[10px] font-bold uppercase tracking-[.25em] text-[var(--public-muted)]">Selección y cuidado profesional</p>
        <div className="public-brand-marquee" aria-label="Nuestras áreas de cuidado">
          <div className="public-brand-track">
            {["CUIDADO DIARIO", "RITUAL BARBERO", "ESTILO PRO", "FÓRMULAS DE AUTOR", "CUIDADO DIARIO", "RITUAL BARBERO", "ESTILO PRO", "FÓRMULAS DE AUTOR"].map((item, index) => <span key={`${item}-${index}`}><Sparkles size={14} />{item}</span>)}
          </div>
        </div>
      </section>

      <section className="public-container py-16 md:py-24">
        <div className="grid gap-5 lg:grid-cols-[1.1fr_.9fr]">
          <div className="public-location-card">
            <span className="grid size-11 place-items-center rounded-full bg-[var(--public-accent)]/10 text-[var(--public-accent)]"><MapPin size={21} /></span>
            <p className="mt-6 text-[10px] font-bold uppercase tracking-[.22em] text-[var(--public-accent)]">Pasa a saludarnos</p>
            <h2 className="mt-3 font-display text-3xl sm:text-4xl">Tu próxima parada está aquí.</h2>
            <p className="mt-4 max-w-md text-sm leading-6 text-[var(--public-muted)]">{shop.address || "Escríbenos y te compartimos la dirección de la barbería."}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              {shop.mapsUrl && <a className="public-button px-5 py-3 text-sm" href={shop.mapsUrl} target="_blank" rel="noreferrer">Cómo llegar <ArrowUpRight size={15} /></a>}
              {whatsappUrl && <a className="public-ghost-button px-5 py-3 text-sm" href={whatsappUrl} target="_blank" rel="noreferrer">Consultar por WhatsApp</a>}
              {shop.phone && <a className="public-ghost-button px-5 py-3 text-sm" href={`tel:${shop.phone}`}>Llamar</a>}
            </div>
          </div>
          <div className="public-map-panel">
            <div className="public-map-grid" />
            <div className="relative z-10 flex h-full flex-col items-center justify-center text-center">
              <span className="grid size-14 place-items-center rounded-full border border-[var(--public-accent)]/40 bg-[var(--public-bg)] text-[var(--public-accent)] shadow-[0_0_40px_#d4a85322]"><MapPin size={24} /></span>
              <p className="mt-4 font-display text-xl">{shop.name}</p>
              <p className="mt-1 max-w-[230px] text-xs text-[var(--public-muted)]">{shop.address || "Ubicación compartida al reservar"}</p>
              {shop.mapsUrl && <a className="mt-4 text-xs text-[var(--public-accent)] underline underline-offset-4" href={shop.mapsUrl} target="_blank" rel="noreferrer">Abrir en mapas</a>}
            </div>
          </div>
        </div>
      </section>

      <section className="public-final-cta">
        <PublicImage src={publicImages.hero[2]} alt="" className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b0b0d]/95 via-[#0b0b0d]/80 to-[#0b0b0d]/45" />
        <div className="public-container relative py-16 md:py-24">
          <p className="text-[10px] font-bold uppercase tracking-[.24em] text-[var(--public-accent)]">¿Listo para tu próxima versión?</p>
          <h2 className="mt-4 max-w-3xl font-display text-4xl leading-tight sm:text-5xl md:text-6xl">Haz espacio para sentirte bien.</h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/70 sm:text-base">Reserva en minutos y deja los detalles en manos de nuestro equipo.</p>
          <Link href={`/${shop.slug}/reservar`} className="public-button mt-8 px-7 py-4">
            Reserva tu cita ahora <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>

      <AnimatePresence>
        {quickService && (
          <motion.div className="public-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setQuickService(null)}>
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="quick-service-title"
              className="public-modal"
              initial={{ opacity: 0, y: 20, scale: .98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: .98 }}
              onClick={(event) => event.stopPropagation()}
            >
              <button type="button" className="public-icon-link absolute right-3 top-3 z-10 bg-black/50" onClick={() => setQuickService(null)} aria-label="Cerrar"><X size={18} /></button>
              <PublicImage src={publicImages.services[0]} alt="" className="h-56 w-full sm:h-64" />
              <div className="p-6 sm:p-8">
                <p className="text-[10px] uppercase tracking-[.2em] text-[var(--public-accent)]">{quickService.category}</p>
                <div className="mt-2 flex items-start justify-between gap-3"><h2 id="quick-service-title" className="font-display text-3xl">{quickService.name}</h2><span className="shrink-0 font-semibold text-[var(--public-accent)]">S/ {quickService.price.toFixed(2)}</span></div>
                <p className="mt-4 text-sm leading-6 text-[var(--public-muted)]">{quickService.description || "Un servicio personalizado y preciso, adaptado a tus preferencias."}</p>
                <p className="mt-4 flex items-center gap-2 text-sm text-[var(--public-muted)]"><Clock3 size={15} />{quickService.durationMin} minutos</p>
                <Link onClick={() => setQuickService(null)} href={`/${shop.slug}/reservar?serviceId=${quickService.id}`} className="public-button mt-6 w-full py-3.5">Reservar este servicio <ArrowUpRight size={16} /></Link>
              </div>
            </motion.div>
          </motion.div>
        )}
        {galleryImage && (
          <motion.div className="public-lightbox" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setGalleryImage(null)}>
            <button type="button" className="public-icon-link absolute right-5 top-5" onClick={() => setGalleryImage(null)} aria-label="Cerrar imagen"><X size={22} /></button>
            <PublicImage src={galleryImage} alt="Trabajo de barbería ampliado" className="h-[80vh] w-[min(90vw,1000px)] rounded-xl" />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

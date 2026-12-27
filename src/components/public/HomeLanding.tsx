"use client";
import {isTemplate} from "@/lib/site";import {Cover} from "./Cover";import {Fragment} from "react";


import Link from "next/link";
import { usePathname } from "next/navigation";
import useEmblaCarousel from "embla-carousel-react";
import { AnimatePresence, animate, motion, useInView } from "framer-motion";
import {
  CalendarDays,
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
  Timer,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { publicImages } from "@/lib/images";
import { PublicImage } from "@/components/public/PublicImage";
import { MapEmbed } from "@/components/public/MapEmbed";

type Service = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  imageUrl:string|null;durationMin: number;
  price: number;
};
type Barber = {
  id: string;
  displayName: string;
  specialty: string | null;
  bio: string | null;
  photoUrl: string | null;
  rating: number | null;
  reviewCount: number;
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

import type {Site} from "@/lib/site";

const categories = [
  { title: "Cortes", code: "CORTE", image: publicImages.categories.cortes, note: "Tu estilo, bien definido", id: "cortes" },
  { title: "Barba", code: "BARBA", image: publicImages.categories.barba, note: "Perfilado con precisión", id: "barba" },
  { title: "Combos", code: "COMBO", image: publicImages.categories.combos, note: "El ritual completo", id: "combos" },
  { title: "Peinados", code: "PEINADO", image: publicImages.categories.peinados, note: "Para cada ocasión", id: "peinados" },
  { title: "Color", code: "COLOR", image: publicImages.categories.color, note: "Un cambio con carácter", id: "color"},
  { title: "Niños", code: "NINOS", image: publicImages.categories.ninos, note: "Pequeños con gran estilo", id: "ninos" },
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

export function HomeLanding({site,
  shop,
  services,
  barbers,
  products,
  reviews,
  stats,
}: {
  site:Site;shop: Shop;
  services: Service[];
  barbers: Barber[];
  products: Product[];
  reviews: Review[];
  stats: { completedAppointments: number; serviceCount: number; barberCount: number; rating: number | null };
}) {
  const path = usePathname();
  useEffect(() => {
    // Al volver desde otra ruta, Next puede buscar el ancla antes de montar la portada.
    if (path !== "/" + shop.slug || window.location.hash !== "#galeria") return;
    const frame = requestAnimationFrame(() => {
      if (window.location.hash !== "#galeria") return;
      const target = document.getElementById("galeria");
      target?.scrollIntoView({ block: "start" });
      target?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [path, shop.slug]);

  const slides=site.slides;
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [activeSlide, setActiveSlide] = useState(0);
  const [serviceTab, setServiceTab] = useState<"popular" | "new" | "combos">("popular");
  const [quickService, setQuickService] = useState<Service | null>(null);
  const [galleryImage, setGalleryImage] = useState<string | null>(null);
  const [compare, setCompare] = useState(50);
  const [reviewIndex, setReviewIndex] = useState(0);

  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => setActiveSlide(emblaApi.selectedScrollSnap());
    const hold = () => setHolding(true);
    const release = () => setHolding(false);
    emblaApi.on("select", onSelect).on("pointerDown", hold).on("pointerUp", release);
    onSelect();
    return () => {
      emblaApi.off("select", onSelect).off("pointerDown", hold).off("pointerUp", release);
    };
  }, [emblaApi]);

  const combos = services.filter((service) => service.category === "COMBO");
  const individual = services.filter((service) => service.category !== "COMBO");
  const tabs = [
    { key: "popular", label: "Selección", items: individual.slice(0, 4) },
    { key: "new", label: "Novedades", items: services.slice(0, 4) },
    { key: "combos", label: "Combos", items: combos },
  ] as const;
  const availableTabs = tabs.filter(({ key, items }) => {
    if (!items.length) return false;
    if (key !== "new") return true;
    return ![tabs[0], tabs[2]].some((tab) =>
      tab.items.length === items.length && items.every((item, i) => item.id === tab.items[i].id)
    );
  });
  const activeTab = availableTabs.find((tab) => tab.key === serviceTab) ?? availableTabs[0];
  const displayedServices = activeTab?.items ?? [];
  const whatsappUrl = shop.whatsapp
    ? `https://wa.me/${shop.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hola, quisiera hacer una consulta a ${shop.name}.`)}`
    : null;
  const visibleReviews = reviews.slice(0, 4);
  const currentReview = visibleReviews[reviewIndex % Math.max(visibleReviews.length, 1)];

  const blocks={benefits:(!site.hidden.includes("benefits") && <>      <section data-block="benefits" id="beneficios" className="border-b border-[var(--public-border)] bg-[#121214]">
        <div className="public-container grid grid-cols-2 divide-x divide-y divide-[var(--public-border)] sm:grid-cols-4 sm:divide-y-0">
          {[
            { icon: CalendarCheck2, title: "Reserva online", detail: "A cualquier hora" },
            { icon: Timer, title: "Tiempo y precio", detail: "Antes de reservar" },
            { icon: Award, title: "Elige profesional", detail: "O el primero disponible" },
            { icon: ShieldCheck, title: "Código privado", detail: "Consulta tu reserva" },
          ].map(({ icon: Icon, title, detail }) => (
            <div key={title} className="flex items-center gap-3 px-3 py-5 sm:justify-center sm:px-5 sm:py-7">
              <span className="grid size-10 shrink-0 place-items-center rounded-full border border-[var(--public-accent)]/25 bg-[var(--public-accent)]/10 text-[var(--public-accent)]"><Icon size={18} /></span>
              <span><span className="block text-xs font-semibold sm:text-sm">{title}</span><span className="mt-1 block text-[10px] text-[var(--public-muted)] sm:text-xs">{detail}</span></span>
            </div>
          ))}
        </div>
      </section></>),
styles:(!site.hidden.includes("styles") && <>      <section data-block="styles" className="public-container py-16 md:py-24">
        <Reveal>
          <SectionHeading
            eyebrow="Encuentra tu look"
            title={site.services.title}
            copy={site.services.copy}
            action={<Link href={`/${shop.slug}/servicios`} className="public-text-link">Explorar servicios <ArrowUpRight size={16} /></Link>}
          />
        </Reveal>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {categories.filter(c=>services.some(s=>s.category===c.code)).map((category, index) => (
            <Reveal key={category.id}>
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
      </section></>),
services:(!site.hidden.includes("services") && <>      <section data-block="services" className="bg-[#121214] py-16 md:py-24">
        <div className="public-container">
          <Reveal>
            <SectionHeading
              eyebrow="La selección del barbero"
              title="Servicios y precios"
              copy="Técnica actual, buen trato y resultados que se sienten tuyos."
              action={<Link href={`/${shop.slug}/servicios`} className="public-text-link">Ver carta completa <ArrowUpRight size={16} /></Link>}
            />
          </Reveal>
          {availableTabs.length > 1 && (
            <div className="mb-7 flex flex-wrap gap-2">
              {availableTabs.map(({ key, label }) => (
                <button key={key} type="button" aria-pressed={activeTab.key === key} onClick={() => setServiceTab(key)} className={`public-chip ${activeTab.key === key ? "public-chip-active" : ""}`}>{label}</button>
              ))}
            </div>
          )}
          {displayedServices.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {displayedServices.map((service, index) => (
                <Reveal key={service.id}>
                  <article className="public-service-card group">
                    <div className="relative">
                      <PublicImage src={service.imageUrl||publicImages.services[index % publicImages.services.length]} alt={`Servicio ${service.name}`} className="h-52 w-full transition-transform duration-700 group-hover:scale-105" />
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
      </section></>),
stats:(!site.hidden.includes("stats") && <>      <section data-block="stats" className="public-container py-16 md:py-20">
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
      </section></>),
team:(!site.hidden.includes("team") && <>      <section data-block="team" className="bg-[#121214] py-16 md:py-24">
        <div className="public-container">
          <Reveal>
            <SectionHeading
              eyebrow="El equipo"
              title={site.team.title}
              copy={site.team.copy}
              action={<Link href={`/${shop.slug}/barberos`} className="public-text-link">Conocer al equipo <ArrowUpRight size={16} /></Link>}
            />
          </Reveal>
          {barbers.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {barbers.slice(0, 4).map((barber) => (
                <Reveal key={barber.id}>
                  <article className="public-barber-card group">
                    <div className="relative">
                      <PublicImage src={barber.photoUrl} initials={barber.displayName} alt={`Retrato de ${barber.displayName}`} className="h-72 w-full grayscale transition duration-500 group-hover:grayscale-0 sm:h-80" />
                      <span className="absolute inset-0 bg-gradient-to-t from-[#121214] via-transparent to-transparent" />
                      <div className="absolute bottom-4 left-4">
                        <p className="font-display text-2xl">{barber.displayName}</p>
                        <p className="mt-1 text-xs text-[var(--public-accent)]">{barber.specialty || "Barbero profesional"}</p>
                      </div>
                    </div>
                    <p className="line-clamp-2 min-h-10 px-4 pt-3 text-xs leading-5 text-[var(--public-muted)]">{barber.bio || "Atención cercana, técnica cuidada y respeto por tu estilo."}</p>
                    <p className="mx-4 mt-3 flex items-center gap-1 text-[10px] text-[var(--public-muted)]">{barber.rating ? <><Star size={12} fill="currentColor" className="text-[var(--public-accent)]" />{barber.rating.toFixed(1)} · {barber.reviewCount} reseñas</> : <><Star size={12} className="text-[var(--public-accent)]" />Tu próxima recomendación puede ser la primera.</>}</p>
                    <Link href={`/${shop.slug}/reservar?barberId=${barber.id}`} className="public-text-link mx-4 mb-4 mt-4 border-t border-[var(--public-border)] pt-4 text-xs">Reservar con {barber.displayName} <ArrowUpRight size={14} /></Link>
                  </article>
                </Reveal>
              ))}
            </div>
          ) : (
            <div className="public-empty-card"><UsersRound size={28} className="text-[var(--public-accent)]" /><div><h3 className="font-display text-xl">Estamos formando un equipo a tu altura.</h3><p className="mt-1 text-sm text-[var(--public-muted)]">Consulta disponibilidad y te ayudaremos a reservar.</p></div></div>
          )}
        </div>
      </section></>),
gallery:(!site.hidden.includes("gallery") && <><section data-block="gallery" id="galeria" tabIndex={-1} className="public-container py-16 md:py-24">        <Reveal>
          <SectionHeading eyebrow="El detalle importa" title={site.work.title} copy={site.work.copy} />
        </Reveal>
<div className={site.gallery.length>1?"grid gap-4 lg:grid-cols-[1.1fr_.9fr]":"grid"}>
          <div className="relative min-h-[320px] overflow-hidden rounded-2xl border border-[var(--public-border)] sm:min-h-[450px]">
<PublicImage src={site.gallery[0].image} alt={site.gallery[0].title} className="absolute inset-0 size-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent" />
            <span className="absolute bottom-5 left-5 text-xs uppercase tracking-[.2em] text-white/75">{site.gallery[0].title}</span>
            <button type="button" className="absolute inset-0 cursor-zoom-in" aria-label={"Ampliar "+site.gallery[0].title} onClick={()=>setGalleryImage(site.gallery[0].image)} />

          </div>
          <div className="grid grid-cols-2 gap-3">
{site.gallery.slice(1).map(({image,title}, index) => (
              <button key={index} type="button" className="group relative min-h-[150px] overflow-hidden rounded-xl border border-[var(--public-border)] sm:min-h-[218px]" onClick={() => setGalleryImage(image)} aria-label={`Ampliar ${title}`}>
                <PublicImage src={image} alt={title} className="absolute inset-0 size-full transition-transform duration-500 group-hover:scale-105" />
                <span className="absolute inset-0 bg-black/0 transition group-hover:bg-black/20" />
                <span className="absolute bottom-3 right-3 grid size-8 place-items-center rounded-full bg-black/40 text-white"><Plus size={16} /></span>
              </button>
            ))}
          </div>
        </div></section></>),
compare:(!site.hidden.includes("compare") && <><section data-block="compare" id={site.hidden.includes("gallery")?"galeria":"comparador"} tabIndex={-1} className="public-container py-8">        <div className="public-compare mt-4">
<PublicImage src={site.right.image} alt={site.right.title} className="absolute inset-0 size-full" />
          <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - compare}% 0 0)` }}>
<PublicImage src={site.left.image} alt={site.left.title} className="absolute inset-0 size-full" />
          </div>
          <span className="public-compare-label left-4">{site.left.title}</span>
          <span className="public-compare-label right-4">{site.right.title}</span>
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
        </div></section></>),
products:(!site.hidden.includes("products") && <>      <section data-block="products" className="bg-[#121214] py-16 md:py-24">
        <div className="public-container">
          <Reveal>
            <SectionHeading eyebrow="En casa también" title={site.products.title} copy={site.products.copy} action={<Link href={`/${shop.slug}/productos`} className="public-text-link">Ver productos <ArrowUpRight size={16} /></Link>} />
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
      </section></>),
steps:(!site.hidden.includes("steps") && <>      <section data-block="steps" className="public-container py-16 md:py-24">
        <Reveal><SectionHeading eyebrow="Así de simple" title="Cómo reservar" /></Reveal>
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
      </section></>),
reviews:(!site.hidden.includes("reviews") && <>      <section data-block="reviews" className="bg-[#121214] py-16 md:py-24">
        <div className="public-container">
          <Reveal><SectionHeading eyebrow="Lo que se siente" title="Opiniones de clientes" /></Reveal>
          {currentReview ? (
            <div className="public-review-card">
              <div className="flex items-center gap-1 text-[var(--public-accent)]" aria-label={`${currentReview.rating} de 5 estrellas`}>
                {Array.from({ length: 5 }).map((_, index) => <Star key={index} size={15} fill={index < currentReview.rating ? "currentColor" : "none"} />)}
              </div>
              <p className="mt-6 max-w-3xl font-display text-2xl leading-relaxed sm:text-3xl">“{currentReview.comment || "Una atención cercana y un resultado que superó mis expectativas."}”</p>
              <div className="mt-7 flex items-center justify-between gap-4">
                <div><p className="text-sm font-semibold">{currentReview.customerName}</p><p className="mt-1 text-xs text-[var(--public-muted)]">Cliente de {shop.name}</p></div>
                {visibleReviews.length > 1 && <div className="reviewTicks">{visibleReviews.map((r,i)=><button type="button" key={r.id} aria-label={"Opinión de "+r.customerName} aria-pressed={r===currentReview} onClick={()=>setReviewIndex(i)}/>)}</div>}
              </div>
            </div>
          ) : (
            <div className="public-review-card"><div className="flex gap-1 text-[var(--public-accent)]">{Array.from({ length: 5 }).map((_, index) => <Star key={index} size={15} />)}</div><p className="mt-5 font-display text-2xl">Tu experiencia también puede ser la próxima recomendación.</p><p className="mt-3 text-sm text-[var(--public-muted)]">Ven a conocernos y cuéntanos qué te pareció.</p></div>
          )}
        </div>
      </section></>),
strip:(!site.hidden.includes("strip") && <>      <section data-block="strip" className="overflow-hidden border-y border-[var(--public-border)] py-8">
        <p className="mb-6 text-center text-[10px] font-bold uppercase tracking-[.25em] text-[var(--public-muted)]">Selección y cuidado profesional</p>
        <div className="public-brand-marquee" aria-label="Nuestras áreas de cuidado">
          <div className="public-brand-track">
            {["CUIDADO DIARIO", "RITUAL BARBERO", "ESTILO PRO", "FÓRMULAS DE AUTOR", "CUIDADO DIARIO", "RITUAL BARBERO", "ESTILO PRO", "FÓRMULAS DE AUTOR"].map((item, index) => <span key={`${item}-${index}`}><Sparkles size={14} />{item}</span>)}
          </div>
        </div>
      </section></>),
location:(!site.hidden.includes("location") && <>      <section data-block="location" className="public-container py-16 md:py-24">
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
          <div className="public-contact-map"><MapEmbed name={shop.name} address={shop.address} /></div>
        </div>
      </section></>),
final:(!site.hidden.includes("final") && <>      <section data-block="final" className="public-final-cta">
        <PublicImage src={slides[slides.length-1].image} alt="" className="absolute inset-0 size-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b0b0d]/95 via-[#0b0b0d]/80 to-[#0b0b0d]/45" />
        <div className="public-container relative py-16 md:py-24">
          <p className="text-[10px] font-bold uppercase tracking-[.24em] text-[var(--public-accent)]">¿Listo para tu próxima versión?</p>
          <h2 className="mt-4 max-w-3xl font-display text-4xl leading-tight sm:text-5xl md:text-6xl">{site.final.title}</h2>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/70 sm:text-base">{site.final.copy}</p>
          <Link href={`/${shop.slug}/reservar`} className="public-button mt-8 px-7 py-4">
            Reserva tu cita ahora <ArrowUpRight size={17} />
          </Link>
        </div>
      </section></>),}
 return (<div>{isTemplate(site.theme)?<Cover site={site} shop={shop} services={services}/>:<section className="studio-hero" aria-label="Reservas">
        <div className="hero-gallery" ref={emblaRef}>
          <div className="flex h-full touch-pan-y">
            {slides.map((slide,i)=><div key={i} className="relative min-w-0 flex-[0_0_100%]">
              <PublicImage src={slide.image} alt={slide.title} className="size-full" priority={i===0} sizes="(min-width: 960px) 65vw, 100vw"/>
            </div>)}
          </div>
        </div>
        <div className="public-container hero-copy">
          <p className="studio-kicker"><span/>{shop.name}</p>
<h1>{site.title}<br/><em>{site.highlight}</em></h1>
<p className="hero-intro">{site.intro}</p>
          <div className="hero-actions">
            <Link className="public-button" href={"/"+shop.slug+"/reservar"}><CalendarDays size={18}/>Reservar cita</Link>
            <Link className="public-ghost-button" href={"/"+shop.slug+"/servicios"}>Ver servicios <ArrowUpRight size={16}/></Link>
          </div>
          <div className="hero-data">
            {stats.rating!=null&&<span><Star size={15} fill="currentColor"/>{stats.rating.toFixed(1)} / 5</span>}
            {!!services.length&&<span>Desde S/ {Math.min(...services.map(s=>s.price)).toFixed(2)}</span>}
            <Link href={"/"+shop.slug+"/mi-cita"}>Consultar mi cita <ArrowRight size={14}/></Link>
          </div>
        </div>
{slides.length>1&&        <div className="hero-pager" role="group" aria-label="Fotos de portada">
          {slides.map((slide, index) => {
            const current = index === activeSlide;
            const action = current ? (paused ? "Reanudar" : "Pausar") : "Mostrar";
            return (
              <button
                key={index}
                type="button"
                aria-current={current || undefined}
                aria-label={action + " · " + slide.title}
                title={action + " · " + slide.title}
                onClick={() => {
                  if (current) setPaused(value => !value);
                  else emblaApi?.scrollTo(index, window.matchMedia("(prefers-reduced-motion: reduce)").matches);
                }}
              >
                {current && emblaApi && (
                  <span
                    style={{ animationPlayState: paused || holding || site.motion==="off" ? "paused" : "running" }}
                    onAnimationEnd={() => emblaApi.scrollNext()}
                  />
                )}
              </button>
            );
          })}
        </div>}
      </section>
}
{site.order.map(k=><Fragment key={k}>{blocks[k]}</Fragment>)}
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
              <PublicImage src={quickService.imageUrl||publicImages.services[0]} alt="" className="h-56 w-full sm:h-64" />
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

"use client";

import {normalizeSearch as normalize} from "@/lib/public-booking";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowUpRight, Clock3, Search, Scissors, SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import { PublicImage } from "@/components/public/PublicImage";
import { publicImages } from "@/lib/images";
import { categoryLabels } from "@/lib/categories";

type Service = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  durationMin: number;
  price: number;
  imageUrl: string | null;
};


export function ServiceCatalog({
  slug,
  services,
  initialCategory,
  initialSearch,
}: {
  slug: string;
  services: Service[];
  initialCategory: string;
  initialSearch: string;
}) {
  const [category, setCategory] = useState(services.some((s) => s.category === initialCategory) ? initialCategory : "TODOS");
  const [search, setSearch] = useState(initialSearch);
  const [sort, setSort] = useState("recommended");
  const [quickService, setQuickService] = useState<Service | null>(null);

  const categories = useMemo(() => ["TODOS", ...Array.from(new Set(services.map((service) => service.category)))], [services]);
  const shownServices = useMemo(() => {
    const filtered = services.filter((service) => (
      (category === "TODOS" || service.category === category)
      && normalize(service.name+" "+(service.description||"")).includes(normalize(search))
    ));
    return filtered.sort((a, b) => {
      if (sort === "price-low") return a.price - b.price;
      if (sort === "price-high") return b.price - a.price;
      if (sort === "duration") return a.durationMin - b.durationMin;
      return a.name.localeCompare(b.name);
    });
  }, [category, search, services, sort]);

  return (
    <div className="public-container min-h-[65vh] py-8 pb-16">
      <Link href={`/${slug}`} className="public-text-link text-sm"><ArrowLeft size={15} /> Inicio</Link>
      <section className="public-page-banner public-service-banner mt-5">
        <PublicImage slot={"banner-services"} src={publicImages.hero[1]} alt="" className="absolute inset-0 size-full" />
        <div className="absolute inset-0 catalog-shade" />
        <div className="relative max-w-2xl">
          <p className="text-[10px] font-bold uppercase tracking-[.24em] text-[var(--public-accent)]">Carta de servicios</p>
          <h1 className="mt-3 font-display text-4xl sm:text-5xl">Servicios y precios</h1>
          <p className="mt-4 max-w-lg text-sm leading-6 text-white/70">Encuentra el servicio adecuado y reserva un horario con nuestro equipo.</p>
          <p className="mt-6 text-xs text-white/60">{services.length === 1 ? "1 servicio disponible" : services.length + " servicios disponibles"}</p>
        </div>
      </section>

      <div className="mt-9 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2 className="font-display text-3xl">Todos los servicios</h2>
          <p className="mt-2 text-sm text-[var(--public-muted)]">Filtra y encuentra tu próximo look.</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <label className="public-booking-search sm:min-w-[220px]"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar servicio" aria-label="Buscar servicio" /></label>
          <label className="public-sort-select"><SlidersHorizontal size={15} /><span className="sr-only">Ordenar servicios</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="recommended">Nombre A–Z</option><option value="price-low">Precio: menor a mayor</option><option value="price-high">Precio: mayor a menor</option><option value="duration">Menor duración</option></select></label>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {categories.map((value) => <button key={value} type="button" aria-pressed={category === value} onClick={() => setCategory(value)} className={`public-chip ${category === value ? "public-chip-active" : ""}`}>{value === "TODOS" ? "Todos" : categoryLabels[value] ?? value}</button>)}
      </div>
          <div className="catalog-summary"><span role="status">{shownServices.length} de {services.length} servicios</span>
            {(search || category !== "TODOS") && <button type="button" onClick={() => { setSearch(""); setCategory("TODOS"); }}>Limpiar filtros</button>}
          </div>

      {shownServices.length ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shownServices.map((service, index) => (
            <article key={service.id} className="public-service-card group">
              <div className="relative">
                <PublicImage slot={"service-"+service.id} src={service.imageUrl ?? publicImages.services[index % publicImages.services.length]} alt={`Servicio ${service.name}`} className="cutFrame w-full" />
                <span className="absolute left-3 top-3 rounded-full border border-white/10 catalog-label px-3 py-1 text-[10px] uppercase tracking-wider text-white">{categoryLabels[service.category] ?? service.category}</span>
                <button type="button" className="public-quick-view" onClick={() => setQuickService(service)}>Vista rápida</button>
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-3"><h3 className="font-display text-2xl">{service.name}</h3><span className="shrink-0 text-sm font-semibold text-[var(--public-accent)]">S/ {service.price.toFixed(2)}</span></div>
                <p className="mt-2 min-h-10 text-sm leading-5 text-[var(--public-muted)]">{service.description || "Un servicio personalizado, pensado para que salgas con tu mejor versión."}</p>
                <div className="mt-5 flex items-center justify-between border-t border-[var(--public-border)] pt-4"><span className="flex items-center gap-1.5 text-xs text-[var(--public-muted)]"><Clock3 size={14} />{service.durationMin} min</span><Link href={`/${slug}/reservar?serviceId=${service.id}`} className="public-text-link text-xs">Reservar <ArrowUpRight size={14} /></Link></div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="public-booking-empty mt-7"><Scissors size={28} className="text-[var(--public-accent)]" /><div><h2 className="font-display text-xl">{services.length ? "No encontramos coincidencias." : "Pronto publicaremos nuestros servicios."}</h2><p className="mt-1 text-sm text-[var(--public-muted)]">{services.length ? "Prueba con otros filtros o palabras." : "Contáctanos para conocer opciones y reservar."}</p></div></div>
      )}

      <AnimatePresence>
        {quickService && (
          <motion.div className="public-modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setQuickService(null)}>
            <motion.div className="public-modal" role="dialog" aria-modal="true" aria-labelledby="service-dialog-title" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }} onClick={(event) => event.stopPropagation()}>
              <button type="button" className="public-icon-link absolute right-3 top-3 z-10 bg-black/50" onClick={() => setQuickService(null)} aria-label="Cerrar"><X size={18} /></button>
              <PublicImage slot={"service-"+quickService.id} src={quickService.imageUrl ?? publicImages.services[0]} alt="" className="cutFrame cutPreview w-full" />
              <div className="p-6"><p className="text-[10px] uppercase tracking-[.2em] text-[var(--public-accent)]">{categoryLabels[quickService.category] ?? quickService.category}</p><div className="mt-2 flex justify-between gap-3"><h2 id="service-dialog-title" className="font-display text-3xl">{quickService.name}</h2><span className="font-semibold text-[var(--public-accent)]">S/ {quickService.price.toFixed(2)}</span></div><p className="mt-4 text-sm leading-6 text-[var(--public-muted)]">{quickService.description || "Un servicio a tu medida, realizado por profesionales que cuidan cada detalle."}</p><p className="mt-4 flex items-center gap-2 text-xs text-[var(--public-muted)]"><Clock3 size={14} />{quickService.durationMin} minutos</p><Link className="public-button mt-6 w-full py-3" href={`/${slug}/reservar?serviceId=${quickService.id}`} onClick={() => setQuickService(null)}>Reservar este servicio <ArrowUpRight size={16} /></Link></div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

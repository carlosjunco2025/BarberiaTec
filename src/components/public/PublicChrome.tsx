"use client";

import { siteAccent } from "@/lib/site-color";
import { MapEmbed } from "./MapEmbed";
import { GuestHelp } from "./GuestHelp";
import Image from "next/image";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarDays,
  Camera,
  Clock3,
  Globe2,
  MapPin,
  Menu,
  MessageCircle,
  Scissors,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";

type PublicShop = {
  maintenanceMode?: boolean;
  name: string;
  slug: string;
  logoUrl: string | null;
  primaryColor: string;
  theme?: string;
  font?: string;
  motion?: string;
  whiteLabel?: boolean;
  showGallery?: boolean;
  address: string | null;
  phone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  facebook: string | null;
  mapsUrl: string | null;
  todayHours: string;
  weeklyHours: { day: string; hours: string }[];
};

const links = [
  { label: "Inicio", href: "" },
  { label: "Servicios", href: "/servicios" },
  { label: "Barberos", href: "/barberos" },
  { label: "Productos", href: "/productos" },
  { label: "Galería", href: "#galeria" },
  { label: "Contacto", href: "/contacto" },
];

function socialHref(value: string | null, network: "instagram" | "facebook") {
  if (!value) return null;
  if (value.startsWith("http")) return value;
  return network === "instagram"
    ? `https://instagram.com/${value.replace(/^@/, "")}`
    : `https://facebook.com/${value}`;
}

export function PublicChrome({
  shop,
  children,
  previewPath,
}: {
  previewPath?: string;
  shop: PublicShop;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const path = previewPath ?? pathname;
  const booking = path === "/" + shop.slug + "/reservar";
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const [logoFailed, setLogoFailed] = useState(false);
  const instagramUrl = socialHref(shop.instagram, "instagram");
  const facebookUrl = socialHref(shop.facebook, "facebook");
  const whatsappNumber = shop.whatsapp?.replace(/\D/g, "");
  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(`Hola, quisiera información sobre ${shop.name}.`)}`
    : null;

  useEffect(() => {
    const updateScroll = () => setScrolled(window.scrollY > 12);
    const updateCart = () => {
      try {
        const saved = window.localStorage.getItem(`barber-cart:${shop.slug}`);
        const items: unknown = saved ? JSON.parse(saved) : [];
        setCartCount(
          Array.isArray(items)
            ? items.reduce(
                (sum: number, item: { quantity?: number }) =>
                  sum + (item.quantity ?? 0),
                0,
              )
            : 0,
        );
      } catch {
        setCartCount(0);
      }
    };

    updateScroll();
    updateCart();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("storage", updateCart);
    window.addEventListener("barber-cart-updated", updateCart);
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("storage", updateCart);
      window.removeEventListener("barber-cart-updated", updateCart);
    };
  }, [shop.slug]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [menuOpen]);
  const navigation: Record<string, number[]> = {
    urban: [0, 4, 1, 2, 3, 5],
    nordic: [0, 1, 4, 3, 2, 5],
    heritage: [0, 2, 1, 4, 5, 3],
    neon: [0, 4, 2, 1, 3, 5],
    executive: [0, 1, 2, 5, 3, 4],
  };
  const orderedLinks =
    navigation[shop.theme ?? ""]?.map((i) => links[i]) ?? links;
  const nav = (mobile = false) => (
    <>
      {orderedLinks
        .filter(
          (link) => shop.showGallery !== false || link.href !== "#galeria",
        )
        .map((link) =>
          link.href === "#galeria" && path === "/" + shop.slug ? (
            <a
              key={link.label}
              href="#galeria"
              onClick={() => mobile && setMenuOpen(false)}
              className={mobile ? "public-drawer-link" : "public-nav-link"}
            >
              {link.label}
            </a>
          ) : (
            <Link
              key={link.label}
              aria-current={
                path === "/" + shop.slug + link.href ? "page" : undefined
              }
              href={`/${shop.slug}${link.href}`}
              scroll={link.href !== "#galeria"}
              onClick={() => mobile && setMenuOpen(false)}
              className={mobile ? "public-drawer-link" : "public-nav-link"}
            >
              {link.label}
            </Link>
          ),
        )}
    </>
  );

  return (
    <div
      className="public-site atelier"
      data-theme={shop.theme}
      data-font={shop.font}
      data-motion={shop.motion}
      data-booking={booking}
      style={
        {
          "--shop-color": shop.primaryColor,
          "--public-accent": siteAccent(
            shop.primaryColor,
            shop.theme === "nordic",
          ),
        } as React.CSSProperties
      }
    >
      <div className="public-topline">
        <div className="public-container flex min-h-9 items-center justify-between gap-4 text-[11px] sm:text-xs">
          <div className="flex items-center gap-4">
            {shop.phone && (
              <a
                href={`tel:${shop.phone}`}
                className="hidden items-center gap-1.5 sm:flex"
              >
                {shop.phone}
              </a>
            )}
            {shop.address && (
              <span className="flex items-center gap-1.5">
                <MapPin size={13} aria-hidden="true" />
                <span className="max-w-[42vw] truncate">{shop.address}</span>
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-1.5 md:flex">
              <Clock3 size={13} aria-hidden="true" />
              {shop.todayHours}
            </span>
            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Instagram"
              >
                <Camera size={14} />
              </a>
            )}
            {facebookUrl && (
              <a
                href={facebookUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="Facebook"
              >
                <Globe2 size={14} />
              </a>
            )}
          </div>
        </div>
      </div>

      <header
        className={`public-header ${scrolled ? "public-header-scrolled" : ""}`}
      >
        <div className="public-container flex h-[76px] items-center justify-between gap-5">
          <Link
            href={`/${shop.slug}`}
            className="flex min-w-0 items-center gap-3"
            data-photo="logo"
            aria-label={`${shop.name}, inicio`}
          >
            {shop.logoUrl && !logoFailed ? (
              <Image
                src={shop.logoUrl}
                alt=""
                width={44}
                height={44}
                unoptimized
                className="size-11 rounded-full object-cover"
                onError={() => setLogoFailed(true)}
              />
            ) : (
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full border border-[var(--public-accent)]/50 bg-[var(--public-accent)]/10 text-[var(--public-accent)]">
                <Scissors size={21} />
              </span>
            )}
            <span className="truncate font-display text-xl font-semibold tracking-tight sm:text-2xl">
              {shop.name}
            </span>
          </Link>

          <nav
            className="hidden items-center gap-5 xl:flex"
            aria-label="Navegación principal"
          >
            {nav()}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <form
              action={`/${shop.slug}/servicios`}
              className="public-search hidden lg:flex"
            >
              <Search size={16} aria-hidden="true" />
              <input
                aria-label="Buscar servicios"
                name="q"
                placeholder="Buscar"
              />
            </form>
            <Link
              href={`/${shop.slug}/mi-cita`}
              className="public-icon-link hidden sm:flex"
              aria-label="Ver mi cita"
              title="Mi cita"
            >
              <CalendarDays size={19} />
            </Link>
            <Link
              href={`/${shop.slug}/productos?cart=1`}
              className="public-icon-link relative"
              aria-label={`Carrito de productos${cartCount ? `, ${cartCount} artículos` : ""}`}
              onClick={(e) => {
                if (
                  path === "/" + shop.slug + "/productos" &&
                  !e.metaKey &&
                  !e.ctrlKey
                ) {
                  e.preventDefault();
                  window.dispatchEvent(new Event("open-shop-cart"));
                }
              }}
              title="Carrito"
            >
              <ShoppingBag size={19} />
              {cartCount > 0 && (
                <span className="public-cart-count">
                  {cartCount > 9 ? "9+" : cartCount}
                </span>
              )}
            </Link>
            <Link
              href={`/${shop.slug}/${shop.maintenanceMode ? "mi-cita" : "reservar"}`}
              className="public-button hidden px-4 py-2.5 text-sm md:inline-flex"
            >
              {shop.maintenanceMode ? "Consultar cita" : "Reservar cita"} <ArrowUpRight size={16} />
            </Link>
            <button
              type="button"
              className="public-icon-link xl:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menú"
              aria-expanded={menuOpen}
            >
              <Menu size={21} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            className="public-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMenuOpen(false)}
          >
            <motion.aside
              className="public-drawer"
              role="dialog"
              aria-label="Menú de la barbería"
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-[var(--public-border)] pb-5">
                <span className="font-display text-xl">{shop.name}</span>
                <button
                  className="public-icon-link"
                  onClick={() => setMenuOpen(false)}
                  aria-label="Cerrar menú"
                >
                  <X size={20} />
                </button>
              </div>
              <nav className="mt-5 flex flex-col" aria-label="Navegación móvil">
                {nav(true)}
              </nav>
              <Link
                href={`/${shop.slug}/${shop.maintenanceMode ? "mi-cita" : "reservar"}`}
                onClick={() => setMenuOpen(false)}
                className="public-button mt-8 w-full justify-center py-3"
              >
                {shop.maintenanceMode ? "Consultar cita" : "Reservar cita"} <ArrowUpRight size={17} />
              </Link>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <main>{children}</main>

      <footer className="public-footer">
        <div className="public-container py-14 md:py-18">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.3fr_0.8fr_1fr_1.2fr]">
            <div>
              <Link
                href={`/${shop.slug}`}
                className="inline-flex items-center gap-3"
              >
                <span className="flex size-10 items-center justify-center rounded-full bg-[var(--public-accent)] text-[#111]">
                  <Scissors size={19} />
                </span>
                <span className="font-display text-2xl">{shop.name}</span>
              </Link>
              <p className="mt-4 max-w-xs text-sm leading-6 text-[var(--public-muted)]">
                Un espacio para cuidar los detalles, encontrar tu estilo y salir
                sintiéndote mejor.
              </p>
              <div className="mt-5 flex gap-2">
                {instagramUrl && (
                  <a
                    className="public-social"
                    href={instagramUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Instagram"
                  >
                    <Camera size={17} />
                  </a>
                )}
                {facebookUrl && (
                  <a
                    className="public-social"
                    href={facebookUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Facebook"
                  >
                    <Globe2 size={17} />
                  </a>
                )}
              </div>
            </div>
            <div>
              <h2 className="public-footer-heading">Explora</h2>
              <div className="mt-4 flex flex-col gap-3 text-sm text-[var(--public-muted)]">
                <Link href={`/${shop.slug}/servicios`}>Servicios</Link>
                <Link href={`/${shop.slug}/barberos`}>Nuestro equipo</Link>
                <Link href={`/${shop.slug}/productos`}>Productos</Link>
                <Link href={`/${shop.slug}/contacto`}>Contacto</Link>
              </div>
            </div>
            <div>
              <h2 className="public-footer-heading">Visítanos</h2>
              <p className="mt-4 text-sm leading-6 text-[var(--public-muted)]">
                {shop.address ?? "Consulta nuestra ubicación por WhatsApp."}
              </p>
              <p className="mt-3 text-sm text-[var(--public-muted)]">
                {shop.todayHours}
              </p>
              <details className="public-hours-details mt-3">
                <summary>Ver horario semanal</summary>
                <div className="mt-2 space-y-1">
                  {shop.weeklyHours.map(({ day, hours }) => (
                    <p key={day} className="flex justify-between gap-5 text-xs">
                      <span>{day}</span>
                      <span>{hours}</span>
                    </p>
                  ))}
                </div>
              </details>
              {shop.mapsUrl && (
                <a
                  className="mt-3 inline-flex items-center gap-1 text-sm text-[var(--public-accent)]"
                  href={shop.mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Cómo llegar <ArrowUpRight size={14} />
                </a>
              )}
            </div>
            <div>
              <h2 className="public-footer-heading">Novedades</h2>
              <p className="mt-4 text-sm leading-6 text-[var(--public-muted)]">
                {whatsappUrl
                  ? "Escríbenos para conocer los últimos servicios y horarios."
                  : "Consulta los servicios y horarios disponibles en la agenda."}
              </p>
              {whatsappUrl ? (
                <a
                  className="public-button mt-4 px-4 py-2.5 text-sm"
                  href={whatsappUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  Hablar por WhatsApp <ArrowUpRight size={15} />
                </a>
              ) : shop.phone ? (
                <a
                  className="mt-4 inline-block text-sm text-[var(--public-accent)]"
                  href={`tel:${shop.phone}`}
                >
                  Llámanos
                </a>
              ) : null}
            </div>
          </div>
          {shop.address && (
            <div className="public-footer-map mt-10">
              <MapEmbed
                mapsUrl={shop.mapsUrl}
                name={shop.name}
                address={shop.address}
              />
            </div>
          )}
          <div className="mt-12 flex flex-col gap-3 border-t border-[var(--public-border)] pt-5 text-xs text-[var(--public-muted)] sm:flex-row sm:items-center sm:justify-between">
            <p>
              © {new Date().getFullYear()} {shop.name}.{" "}
              {!shop.whiteLabel && <span> · Reservas con Trimly</span>}
            </p>
            <Link href="/legal#privacidad">Privacidad y condiciones</Link>
          </div>
        </div>
      </footer>

      {whatsappUrl && (
        <a
          className="public-whatsapp"
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          aria-label="Contactar por WhatsApp"
          title={"WhatsApp · " + shop.name}
        >
          <MessageCircle size={25} aria-hidden />
        </a>
      )}

      {!menuOpen && (
        <GuestHelp key={shop.slug} shop={shop} whatsapp={whatsappUrl} />
      )}
      <nav className="public-mobile-bar" aria-label="Accesos rápidos">
        <Link href={`/${shop.slug}`}>
          <Scissors size={18} />
          <span>Inicio</span>
        </Link>
        <Link href={`/${shop.slug}/servicios`}>
          <Search size={18} />
          <span>Servicios</span>
        </Link>
        <Link href={`/${shop.slug}/${shop.maintenanceMode ? "contacto" : "reservar"}`} className="public-mobile-book">
          {shop.maintenanceMode ? <MessageCircle size={20} /> : <CalendarDays size={20} />}
          <span>{shop.maintenanceMode ? "Contacto" : "Reservar"}</span>
        </Link>
        <Link href={`/${shop.slug}/mi-cita`}>
          <CheckCircle2 size={18} />
          <span>Mi cita</span>
        </Link>
      </nav>
      <Toaster position="top-center" richColors theme="dark" />
    </div>
  );
}

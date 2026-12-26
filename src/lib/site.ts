import { z } from "zod";
import { publicImages } from "./images";

export const sections = {
  benefits: "Ventajas",
  styles: "Categorías",
  services: "Servicios",
  stats: "Cifras",
  team: "Equipo",
  gallery: "Galería",
  compare: "Comparador",
  products: "Productos",
  steps: "Cómo reservar",
  reviews: "Opiniones",
  strip: "Franja de marcas",
  location: "Ubicación",
  final: "Invitación final",
};
export const themes = {
  studio: "Estudio",
  editorial: "Editorial",
  cinema: "Panorámico",
};
const text = (n: number) => z.string().trim().min(1).max(n);
const https = z.url({ protocol: /^https$/ }).max(1024);
const image = z.union([
  https,
  z.string().regex(/^\/api\/fotos\/[a-z0-9]{20,40}$/),
  z
    .string()
    .max(900000)
    .regex(/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/),
]);
const photo = z.object({ image, title: text(50) });
const pair = z.object({ title: text(70), copy: text(200) });
export const siteSchema = z.object({
  theme: z.enum(["studio", "editorial", "cinema"]),
  primaryColor: z.string().regex(/^#[a-f0-9]{6}$/i),
  logoUrl: z.union([image, z.literal("")]),
  address: z.string().trim().max(220),
  instagram: z.union([
    https,
    z
      .string()
      .regex(/^@?[a-zA-Z0-9._-]*$/)
      .max(80),
  ]),
  facebook: z.union([
    https,
    z
      .string()
      .regex(/^@?[a-zA-Z0-9._-]*$/)
      .max(80),
  ]),
  mapsUrl: z.union([https, z.literal("")]),
  title: text(34),
  highlight: text(34),
  intro: text(220),
  slides: z.array(photo).min(1).max(6),
  gallery: z.array(photo).min(1).max(9),
  left: photo,
  right: photo,
  hidden: z
    .array(
      z.enum(
        Object.keys(sections) as [
          keyof typeof sections,
          ...(keyof typeof sections)[],
        ],
      ),
    )
    .max(13),
  services: pair,
  team: pair,
  work: pair,
  products: pair,
  final: pair,
});
export type Site = z.infer<typeof siteSchema>;
export type Branding = {
  primaryColor: string;
  logoUrl: string | null;
  address: string | null;
  instagram: string | null;
  facebook: string | null;
  mapsUrl: string | null;
};
export function getSite(shop: Branding, raw?: string | null): Site {
  const base = {
    primaryColor: shop.primaryColor,
    logoUrl: shop.logoUrl || "",
    address: shop.address || "",
    instagram: shop.instagram || "",
    facebook: shop.facebook || "",
    mapsUrl: shop.mapsUrl || "",
  };
  if (raw) return { ...JSON.parse(raw), ...base };
  return {
    ...base,
    theme: "studio",
    hidden: [],
    title: "Tu estilo.",
    highlight: "Tu horario.",
    intro:
      "Elige tu servicio y quién te atiende. Consulta horarios disponibles y reserva sin crear una cuenta.",
    slides: publicImages.hero.map((image, i) => ({
      image,
      title: ["Perfilado de barba", "Corte y textura", "Acabado a medida"][i],
    })),
    gallery: publicImages.gallery
      .slice(0, 5)
      .map((image, i) => ({ image, title: "Estilo " + (i + 1) })),
    left: { image: publicImages.gallery[3], title: "Fade" },
    right: { image: publicImages.gallery[1], title: "Clásico" },
    services: {
      title: "Servicios y precios",
      copy: "Técnica actual, buen trato y resultados que se sienten tuyos.",
    },
    team: {
      title: "Conoce al equipo",
      copy: "Profesionales con criterio, experiencia y atención a tu medida.",
    },
    work: {
      title: "Un vistazo al oficio.",
      copy: "Imágenes de referencia para elegir tu próximo corte.",
    },
    products: {
      title: "Productos para tu rutina",
      copy: "Pequeños esenciales para mantener el corte y cuidar tu rutina.",
    },
    final: {
      title: "Haz espacio para sentirte bien.",
      copy: "Reserva en minutos y deja los detalles en manos de nuestro equipo.",
    },
  };
}
export function photos(site: Site) {
  return [...site.slides, ...site.gallery, site.left, site.right];
}
export function assetIds(site: Site) {
  return [
    ...new Set(
      [site.logoUrl, ...photos(site).map((p) => p.image)]
        .filter((s) => s.startsWith("/api/fotos/"))
        .map((s) => s.split("/").pop()!),
    ),
  ];
}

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
export const templates = {
  obsidian: {
    label: "Obsidian",
    tone: "#e1b879",
    note: "Lujo · retrato y oro",
    level: 0,
  },
  urban: {
    label: "Urban",
    tone: "#d1fc39",
    note: "Calle · cartel gráfico",
    level: 0,
  },
  nordic: {
    label: "Nordic",
    tone: "#365b4b",
    note: "Luz · composición editorial",
    level: 1,
  },
  heritage: {
    label: "Heritage",
    tone: "#dfac6b",
    note: "Oficio · salón clásico",
    level: 1,
  },
  neon: {
    label: "Neon",
    tone: "#39f5dc",
    note: "Noche · luz y movimiento",
    level: 2,
  },
  executive: {
    label: "Executive",
    tone: "#97c4ff",
    note: "Azul · agenda y tarifas",
    level: 2,
  },
} as const;
export type Template = keyof typeof templates;
export const isTemplate = (t: string): t is Template =>
  Object.hasOwn(templates, t);
export const sectionKeys = Object.keys(sections) as (keyof typeof sections)[];
const leads: Record<keyof typeof themes, (keyof typeof sections)[]> = {
  studio: ["benefits", "styles", "services"],
  editorial: ["gallery", "team", "services", "reviews"],
  cinema: ["compare", "gallery", "styles", "services"],
  obsidian: ["services", "team", "reviews", "gallery"],
  urban: ["styles", "gallery", "services", "strip"],
  nordic: ["team", "gallery", "steps", "services"],
  heritage: ["reviews", "team", "services", "location"],
  neon: ["gallery", "styles", "stats", "services"],
  executive: ["steps", "team", "services", "location"],
};
export function layoutFor(theme: keyof typeof themes) {
  const lead = leads[theme];
  return [...lead, ...sectionKeys.filter((k) => !lead.includes(k))];
}
export const tiers = ["Inicio", "Equipo", "Estudio"];
export function levelFor(plan?: string) {
  return plan
    ? Math.max(
        0,
        tiers.findIndex((t) => t.toLowerCase() === plan.trim().toLowerCase()),
      )
    : 0;
}
export const themes = {
  obsidian: "Obsidian",
  urban: "Urban",
  nordic: "Nordic",
  heritage: "Heritage",
  neon: "Neon",
  executive: "Executive",
  studio: "Estudio",
  editorial: "Editorial",
  cinema: "Panorámico",
};
const text = (n: number) => z.string().trim().min(1).max(n);
const https = z
  .url({ protocol: /^https$/ })
  .max(2048)
  .refine((url) => {
    try {
      const u = new URL(url);
      return !u.username && !u.password;
    } catch {
      return false;
    }
  });
const image = z.union([
  https,
  z.string().regex(/^\/api\/fotos\/[a-z0-9]{20,40}$/),
  z
    .string()
    .max(900000)
    .regex(/^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/),
]);
const framing = z
  .object({
    x: z.number().min(0).max(100).default(50),
    y: z.number().min(0).max(100).default(50),
    zoom: z.number().min(1).max(3).default(1),
  })
  .optional();
const photo = z.object({ image, title: text(50), framing });
const mediaKey = z
  .string()
  .regex(
    /^(?:banner-(?:products|team|services)|category-[A-Z_]+|(?:product|service|barber)-[a-zA-Z0-9_-]{1,80})$/,
  );
const media = z
  .record(mediaKey, z.array(photo).max(5))
  .refine(
    (m) =>
      Object.keys(m).length <= 500 &&
      Object.entries(m).every(
        ([k, v]) =>
          (k.startsWith("product-") || v.length <= 1) &&
          new Set(v.map((p) => p.image)).size === v.length,
      ),
  );
export const testimonial = z.object({
  customerName: text(60),
  comment: text(360),
  rating: z.number().int().min(1).max(5),
});
const pair = z.object({ title: text(140), copy: text(600) });
export const siteSchema = z.object({
  media: media.default({}),
  library: z.array(image).max(200).default([]),
  testimonials: z.array(testimonial).max(8).nullable().default(null),
  theme: z.enum(
    Object.keys(themes) as [keyof typeof themes, ...(keyof typeof themes)[]],
  ),
  font: z.enum(["auto", "sans", "serif", "mono"]).default("auto"),
  motion: z.enum(["off", "soft", "dynamic"]).default("soft"),
  whiteLabel: z.boolean().default(false),
  video: z.union([https, z.literal("")]).default(""),
  order: z
    .array(
      z.enum(
        sectionKeys as [keyof typeof sections, ...(keyof typeof sections)[]],
      ),
    )
    .length(sectionKeys.length)
    .refine((v) => new Set(v).size === sectionKeys.length)
    .default(() => [...sectionKeys]),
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
  title: text(72),
  highlight: text(72),
  intro: text(420),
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
  if (raw) {
    const { history: _, ...content } = JSON.parse(raw);
    void _;
    return {
      font: "auto",
      motion: "soft",
      whiteLabel: false,
      video: "",
      order: [...sectionKeys],
      media: {},
      library: [],
      testimonials: null,
      ...content,
      ...base,
    };
  }
  return {
    ...base,
    media: {},
    library: [],
    testimonials: null,
    theme: "studio",
    font: "auto",
    motion: "soft",
    whiteLabel: false,
    video: "",
    order: [...sectionKeys],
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
  return [
    ...site.slides,
    ...site.gallery,
    site.left,
    site.right,
    ...Object.values(site.media ?? {}).flat(),
  ];
}
export function assetIds(site: Site, includeLibrary = false) {
  return [
    ...new Set(
      [
        site.logoUrl,
        ...(includeLibrary ? (site.library ?? []) : []),
        ...photos(site).map((p) => p.image),
      ]
        .filter((s) => s.startsWith("/api/fotos/"))
        .map((s) => s.split("/").pop()!),
    ),
  ];
}
export function planIssue(s: Site, level: number) {
  if (isTemplate(s.theme) && templates[s.theme].level > level)
    return "Disponible desde el plan " + tiers[templates[s.theme].level];
  const preset = layoutFor(s.theme);
  if (
    level < 1 &&
    (s.font !== "auto" ||
      (s.order.some((k, i) => sectionKeys[i] !== k) &&
        s.order.some((k, i) => preset[i] !== k)))
  )
    return "La tipografía y el orden requieren Equipo o Estudio.";
  if (level < 2 && (s.motion === "dynamic" || s.whiteLabel))
    return "La animación avanzada y ocultar la marca requieren Estudio.";
  return "";
}
export type Snapshot = { at: string; site: Site };
export function snapshots(raw?: string | null): Snapshot[] {
  if (!raw) return [];
  return z
    .array(z.object({ at: z.iso.datetime(), site: siteSchema }))
    .max(5)
    .catch([])
    .parse(JSON.parse(raw).history);
}

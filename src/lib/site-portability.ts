import { z } from "zod";
import { photos, siteSchema, type Site } from "./site";

type Entry = { id: string; name: string };
export type TransferCatalog = {
  products: Entry[];
  services: Entry[];
  barbers: { id: string; displayName: string }[];
};
const kinds = ["product", "service", "barber"] as const;
export const portableSchema = z.object({
  format: z.literal("trimly-site"),
  version: z.literal(1),
  site: siteSchema,
  catalog: z.array(z.object({
    kind: z.enum(kinds),
    id: z.string().min(1).max(80),
    name: z.string().min(1).max(200),
  })).max(500),
});
export type PortableSite = z.infer<typeof portableSchema>;

function entries(catalog: TransferCatalog) {
  return [
    ...catalog.products.map((x) => ({ kind: "product" as const, id: x.id, name: x.name })),
    ...catalog.services.map((x) => ({ kind: "service" as const, id: x.id, name: x.name })),
    ...catalog.barbers.map((x) => ({ kind: "barber" as const, id: x.id, name: x.displayName })),
  ];
}

export function portableSite(site: Site, catalog: TransferCatalog): PortableSite {
  const keys = new Set(Object.keys(site.media));
  return portableSchema.parse({
    format: "trimly-site",
    version: 1,
    site,
    catalog: entries(catalog).filter((x) => keys.has(x.kind + "-" + x.id)),
  });
}

export function parsePortableSite(value: unknown): PortableSite {
  return portableSchema.parse(value);
}

export function prepareSiteImport(bundle: PortableSite, catalog: TransferCatalog) {
  const site = siteSchema.parse(bundle.site);
  const targets = entries(catalog);
  const warnings: string[] = [];
  const media: Site["media"] = {};
  const normalize = (s: string) => s.trim().toLocaleLowerCase("es-PE");
  for (const [key, photos] of Object.entries(site.media)) {
    const kind = kinds.find((k) => key.startsWith(k + "-"));
    if (!kind) {
      media[key] = photos;
      continue;
    }
    const source = bundle.catalog.find((x) => x.kind === kind && x.id === key.slice(kind.length + 1));
    const matches = source
      ? targets.filter((x) => x.kind === kind && normalize(x.name) === normalize(source.name))
      : [];
    if (matches.length !== 1 || media[kind + "-" + matches[0]?.id]) {
      warnings.push(source ? source.name : key);
      continue;
    }
    media[kind + "-" + matches[0].id] = photos;
  }
  site.media = media;
  return { site, warnings };
}

export async function embedSiteImages(
  source: Site,
  load: (path: string) => Promise<string>,
): Promise<Site> {
  const site = siteSchema.parse(source);
  const converted = new Map<string, string>();
  async function convert(path: string) {
    if (!path.startsWith("/api/fotos/")) return path;
    const cached = converted.get(path);
    if (cached) return cached;
    const image = await load(path);
    converted.set(path, image);
    return image;
  }
  site.logoUrl = await convert(site.logoUrl);
  for (const photo of photos(site)) photo.image = await convert(photo.image);
  for (let i = 0; i < site.library.length; i++) site.library[i] = await convert(site.library[i]);
  return siteSchema.parse(site);
}

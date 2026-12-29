import type { Data } from "@/app/admin/diseno/Live";
import { siteSchema, type Site } from "./site";
import { publicImages } from "./images";
import { strToU8, zipSync } from "fflate";

export function proposal(
  { data, hours }: Data,
  draft: Site,
  includeTestimonials: boolean,
) {
  const site = siteSchema.parse({
    ...draft,
    library: [],
    testimonials: includeTestimonials ? draft.testimonials : null,
  });
  const hidden = new Set(site.hidden);
  hidden.add("stats");
  if (!data.barbers.length) hidden.add("team");
  if (!data.products.length) hidden.add("products");
  if (!site.address && !site.mapsUrl) hidden.add("location");
  for (const [section, key] of [
    ["gallery", "work"],
    ["team", "team"],
    ["products", "products"],
    ["services", "services"],
    ["final", "final"],
  ] as const) {
    if (hidden.has(section)) site[key] = { title: "", copy: "" };
  }
  if (!site.testimonials?.length || hidden.has("reviews")) {
    hidden.add("reviews");
    site.testimonials = null;
  }
  if (hidden.has("location")) {
    site.mapsUrl = "";
    site.address = "";
  }
  site.facebook = "";
  site.instagram = "";
  const replacement = { image: publicImages.hero[0], title: "Estilo" };
  if (hidden.has("gallery")) site.gallery = [replacement];
  if (hidden.has("compare")) {
    site.left = replacement;
    site.right = replacement;
  }
  const media: Site["media"] = {};
  function key(prefix: string, id: string, i: number) {
    const next = String(i + 1),
      list = site.media[prefix + "-" + id];
    if (list?.length) media[prefix + "-" + next] = list;
    return next;
  }
  const services = data.services.map(
    ({ id, name, description, category, price, durationMin, imageUrl }, i) => ({
      id: key("service", id, i),
      name,
      description,
      category,
      price,
      durationMin,
      imageUrl: site.media["service-" + id]?.length ? null : imageUrl,
    }),
  );
  if (!hidden.has("styles"))
    for (const s of services) {
      const k = "category-" + s.category;
      if (site.media[k]) media[k] = site.media[k];
    }
  const barbers = hidden.has("team")
    ? []
    : data.barbers.map(({ id, displayName, specialty, bio, photoUrl }, i) => ({
        id: key("barber", id, i),
        displayName,
        specialty,
        bio,
        photoUrl: site.media["barber-" + id]?.length ? null : photoUrl,
        rating: null,
        reviewCount: 0,
      }));
  const products = hidden.has("products")
    ? []
    : data.products.map(({ id, name, imageUrl, price }, i) => ({
        id: key("product", id, i),
        name,
        imageUrl: site.media["product-" + id]?.length ? null : imageUrl,
        price,
      }));
  site.media = media;
  site.hidden = [...hidden];
  return {
    site,
    services,
    products,
    barbers,
    shop: {
      slug: "demo",
      name: data.shop.name,
      address: site.address,
      phone: null,
      whatsapp: null,
      mapsUrl: site.mapsUrl,
    },
    reviews: [],
    stats: {
      completedAppointments: 0,
      serviceCount: services.length,
      barberCount: barbers.length,
      rating: null,
    },
    weekly: hidden.has("location")
      ? []
      : hours.weekly.map(({ day, hours }) => ({ day, hours })),
  };
}
export type Proposal = ReturnType<typeof proposal>;
const policy =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; media-src https:; frame-src https://www.google.com; base-uri 'none'; form-action 'none'; connect-src 'none'";
const html =
  '<!doctype html><html lang="es-PE"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="' +
  policy +
  '"><title>Demostración · Trimly</title><link rel="stylesheet" href="./app.css"><body><div id="demo"></div><script src="./carta.js"></script><script src="./app.js"></script></body></html>';
const headers =
  "/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  X-Frame-Options: DENY\n  Cache-Control: no-cache\n  Referrer-Policy: no-referrer\n  Content-Security-Policy: " +
  policy +
  "; frame-ancestors 'none'\n";
export async function makeZip(p: Proposal) {
  const files: Record<string, Uint8Array> = {
    "index.html": strToU8(html),
    _headers: strToU8(headers),
  };
  const paths = new Map<string, string>();
  function register(value: string | null) {
    if (!value) return;
    if (
      /^\/api\/fotos\/[a-z0-9]{20,40}$/.test(value) ||
      /^data:image\/webp;base64,[a-zA-Z0-9+/]+=*$/.test(value)
    ) {
      if (!paths.has(value))
        paths.set(value, "media/" + (paths.size + 1) + ".webp");
    } else {
      let url: URL;
      try {
        url = new URL(value);
      } catch {
        throw Error("Revisa los enlaces de las imágenes.");
      }
      if (
        url.protocol !== "https:" ||
        url.username ||
        url.password ||
        /^(localhost|127\.|0\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[)/.test(
          url.hostname,
        ) ||
        [...url.searchParams.keys()].some((k) =>
          /token|secret|signature|credential|api[-_]?key/i.test(k),
        )
      )
        throw Error(
          "Usa fotos subidas al editor o enlaces HTTPS públicos sin credenciales.",
        );
    }
  }
  const s = p.site;
  [
    s.logoUrl,
    s.video,
    s.mapsUrl,
    ...s.slides.map((x) => x.image),
    ...s.gallery.map((x) => x.image),
    s.left.image,
    s.right.image,
    ...Object.values(s.media)
      .flat()
      .map((x) => x.image),
    ...p.services.map((x) => x.imageUrl),
    ...p.products.map((x) => x.imageUrl),
    ...p.barbers.map((x) => x.photoUrl),
  ].forEach(register);
  let bytes = 0;
  for (const [path, name] of paths) {
    const r = await fetch(path, { cache: "no-store", redirect: "error" });
    if (!r.ok || r.headers.get("content-type") !== "image/webp")
      throw Error("No se pudo incluir una foto. Revisa la galería.");
    const img = new Uint8Array(await r.arrayBuffer());
    if (
      String.fromCharCode(...img.slice(0, 4)) !== "RIFF" ||
      String.fromCharCode(...img.slice(8, 12)) !== "WEBP"
    )
      throw Error("La imagen no es WebP.");
    if ((bytes += img.length) > 32 * 1024 * 1024)
      throw Error("Reduce las fotos de la propuesta a menos de 32 MB.");
    files[name] = img;
  }
  for (const name of ["app.js", "app.css"]) {
    const r = await fetch("/trimly-export/" + name, {
      cache: "no-store",
      redirect: "error",
    });
    if (
      !r.ok ||
      !/javascript|text\/css/.test(r.headers.get("content-type") || "")
    )
      throw Error(
        "Faltan archivos de exportación. Reinicia Trimly con npm run dev.",
      );
    files[name] = new Uint8Array(await r.arrayBuffer());
  }
  files["carta.js"] = strToU8(
    "window.TRIMLY=" +
      JSON.stringify(p, (_, v) =>
        paths.has(v) ? "/" + paths.get(v) : v,
      ).replaceAll("<", "\\u003c") +
      ";",
  );
  return zipSync(files, { level: 0 });
}

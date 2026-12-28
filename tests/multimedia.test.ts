import { expect, it } from "vitest";
import { assetIds, getSite, siteSchema } from "../src/lib/site";
const base = getSite({
  logoUrl: null,
  address: null,
  instagram: null,
  facebook: null,
  mapsUrl: null,
  primaryColor: "#112233",
});
const photos = Array.from({ length: 6 }, (_, i) => ({
  image: "https://example.org/" + i + ".jpg",
  title: "Producto",
}));
it("acepta diseños antiguos sin biblioteca ni testimonios editados", () => {
  const old = JSON.parse(JSON.stringify(base));
  delete old.library;
  delete old.media;
  delete old.testimonials;
  expect(siteSchema.parse(old)).toEqual(base);
});
it("admite hasta cinco fotos distintas por producto y una por servicio", () => {
  const valid = (key: string, items: typeof photos) =>
    siteSchema.safeParse({ ...base, media: { [key]: items } }).success;
  expect(valid("product-abc", photos.slice(0, 5))).toBe(true);
  expect(valid("product-abc", photos)).toBe(false);
  expect(valid("product-abc", [photos[0], photos[0]])).toBe(false);
  expect(valid("service-abc", photos.slice(0, 2))).toBe(false);
  expect(valid("barber-abc", [photos[1]])).toBe(true);
  expect(valid("product-abc", [])).toBe(true);
});
it("separa biblioteca privada y fotos publicadas", () => {
  const a = "a".repeat(32),
    b = "b".repeat(32);
  const site = {
    ...base,
    library: ["/api/fotos/" + a],
    media: { "product-p": [{ image: "/api/fotos/" + b, title: "Caja" }] },
  };
  expect(assetIds(site)).toEqual([b]);
  expect(assetIds(site, true)).toEqual([a, b]);
});
it("valida encuadres, fuentes y testimonios", () => {
  const check = (photo: object) =>
    siteSchema.safeParse({
      ...base,
      media: { "banner-products": [{ ...photos[0], ...photo }] },
    }).success;
  expect(check({ framing: { x: 0, y: 70, zoom: 1.8 } })).toBe(true);
  expect(check({ framing: { zoom: 4 } })).toBe(false);
  expect(check({ image: "http://example.org/a.jpg" })).toBe(false);
  expect(check({ image: "https://user:pass@example.org/a.jpg" })).toBe(false);
  expect(
    siteSchema.safeParse({
      ...base,
      testimonials: [{ customerName: "Ana", comment: "Bien", rating: 6 }],
    }).success,
  ).toBe(false);
});

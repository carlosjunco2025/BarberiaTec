import { describe, it, expect } from "vitest";
import { getSite, siteSchema, assetIds } from "../src/lib/site";
import { limaDay, noticeKey } from "../src/lib/notices";
import { requestError } from "../src/server/guard";
const shop = {
  logoUrl: null,
  primaryColor: "#b98935",
  address: null,
  mapsUrl: null,
  instagram: null,
  facebook: null,
};
describe("Diseño web", () => {
  it("acepta los nuevos límites del editor y rechaza textos más largos", () => {
    const site = {
      ...getSite(shop),
      title: "a".repeat(72),
      highlight: "b".repeat(72),
      intro: "c".repeat(420),
      services: { title: "d".repeat(140), copy: "e".repeat(600) },
    };
    expect(siteSchema.safeParse(site).success).toBe(true);
    for (const key of ["title", "highlight", "intro"] as const)
      expect(
        siteSchema.safeParse({ ...site, [key]: site[key] + "x" }).success,
      ).toBe(false);
    for (const key of ["title", "copy"] as const)
      expect(
        siteSchema.safeParse({
          ...site,
          services: { ...site.services, [key]: site.services[key] + "x" },
        }).success,
      ).toBe(false);
  });
  it("mantiene una portada completa para una tienda sin edición", () => {
    const site = siteSchema.parse(getSite(shop));
    expect(site.slides).toHaveLength(3);
    expect(site.hidden).toEqual([]);
    expect(site.primaryColor).toEqual(shop.primaryColor);
  });
  it("admite un único fotograma pero no una portada vacía", () => {
    const site = getSite(shop);
    expect(
      siteSchema.safeParse({ ...site, slides: site.slides.slice(0, 1) })
        .success,
    ).toBe(true);
    expect(siteSchema.safeParse({ ...site, slides: [] }).success).toBe(false);
  });
  it("rechaza destinos no HTTPS y referencias a rutas ajenas", () => {
    for (const patch of [
      { mapsUrl: "http://example.org" },
      { logoUrl: "/admin" },
      { instagram: "javascript:alert(0)" },
      { primaryColor: "red" },
      { hidden: ["unknown"] },
    ])
      expect(siteSchema.safeParse({ ...getSite(shop), ...patch }).success).toBe(
        false,
      );
  });
  it("conserva cada imagen en uso una vez y separa la identidad de cada tienda", () => {
    const site = getSite(shop);
    const id = "a".repeat(24);
    site.gallery[0].image = site.left.image = "/api/fotos/" + id;
    expect(assetIds(site)).toEqual([id]);
    expect(assetIds(getSite(shop))).toEqual([]);
    expect(
      getSite({ ...shop, address: "Lima" }, JSON.stringify(site)).address,
    ).toBe("Lima");
  });
  it("completa las preferencias ausentes cuando el JSON publicado es parcial", () => {
    const partial = getSite(shop, JSON.stringify({ theme: "obsidian" }));
    expect(partial.theme).toBe("obsidian");
    expect(partial.hidden).toEqual([]);
    expect(partial.order).toEqual(getSite(shop).order);
    expect(siteSchema.parse(partial).theme).toBe("obsidian");
    expect(getSite(shop, JSON.stringify({ hidden: ["gallery"] })).hidden).toEqual([
      "gallery",
    ]);
  });
  it("limita las cargas grandes al editor", () => {
    const check = (path: string, size: number) =>
      requestError(
        new Request("https://local.test/api/admin/" + path, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "content-length": String(size),
          },
        }),
      );
    expect(check("diseno", 40000)).toBe(0);
    expect(check("manage", 40000)).toBe(413);
    expect(check("diseno", 9 * 1024 * 1024)).toBe(413);
  });
});
describe("Avisos", () => {
  it("dirige a la fecha de Lima incluso después de medianoche UTC", () =>
    expect(limaDay(new Date("2026-12-25T02:30:00Z"))).toBe("2026-12-24"));
  it("separa el estado de lectura al cancelar una cita o cambiar el stock", () => {
    const time = new Date(1);
    expect(noticeKey("booking", "a", time)).not.toBe(
      noticeKey("cancel", "a", time),
    );
    expect(noticeKey("stock", "a", time)).not.toBe(
      noticeKey("stock", "a", new Date(2)),
    );
  });
});

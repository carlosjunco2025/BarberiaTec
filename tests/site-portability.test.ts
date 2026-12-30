import { describe, expect, it, vi } from "vitest";
import { getSite } from "../src/lib/site";
import {
  embedSiteImages,
  parsePortableSite,
  portableSite,
  prepareSiteImport,
} from "../src/lib/site-portability";

const site = () => getSite({
  primaryColor: "#123456", logoUrl: null, address: null,
  instagram: null, facebook: null, mapsUrl: null,
});
const catalog = {
  products: [{ id: "old", name: "Cera" }],
  services: [],
  barbers: [],
};

describe("transferencia visual", () => {
  it("reconciles catalog photos by unique name in the destination", () => {
    const source = site();
    source.media = { "product-old": [source.left] };
    const bundle = portableSite(source, catalog);
    const result = prepareSiteImport(bundle, {
      ...catalog, products: [{ id: "new", name: "cera" }],
    });
    expect(result.site.media["product-new"]).toEqual([source.left]);
    expect(result.warnings).toEqual([]);
    expect(source.media["product-old"]).toBeDefined();
  });

  it("reports ambiguous or missing catalog entries", () => {
    const source = site();
    source.media = { "product-old": [source.left] };
    const result = prepareSiteImport(portableSite(source, catalog), {
      ...catalog, products: [{ id: "a", name: "Cera" }, { id: "b", name: "Cera" }],
    });
    expect(result.site.media).toEqual({});
    expect(result.warnings).toEqual(["Cera"]);
  });

  it("rejects unsupported bundles", () => {
    expect(() => parsePortableSite({ format: "trimly-site", version: 2 })).toThrow();
  });

  it("embeds each local image once", async () => {
    const source = site();
    source.logoUrl = "/api/fotos/abcdefghijklmnopqrst";
    source.left = { ...source.left, image: source.logoUrl };
    source.library = [source.logoUrl];
    const load = vi.fn(async () => "data:image/webp;base64,YQ==");
    const result = await embedSiteImages(source, load);
    expect(load).toHaveBeenCalledTimes(1);
    expect(result.left.image).toBe(result.logoUrl);
    expect(source.logoUrl).toMatch(/^\/api\/fotos\//);
  });
});

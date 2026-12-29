import { it, expect, vi, afterEach } from "vitest";
import { unzipSync, strFromU8 } from "fflate";
import { proposal, makeZip } from "../src/lib/showcase";
import { demoSite } from "../src/lib/demo-site";
import { presets } from "../src/app/plataforma/ventas/estudio/presets";
import type { Data } from "../src/app/admin/diseno/Live";
const site = demoSite(presets[1].data);
const data: Data["data"] = {
  site: { ...site, library: [] },
  shop: {
    name: "A </script>",
    phone: "PRIVATE",
    whatsapp: "PRIVATE",
    slug: "PRIVATE",
    address: "",
    mapsUrl: "",
  },
  services: [
    {
      id: "PRIVATE",
      name: "Corte",
      price: 20,
      category: "CORTE",
      durationMin: 30,
      description: null,
      imageUrl: null,
    },
  ],
  barbers: [],
  products: [],
  reviews: [
    { id: "PRIVATE", comment: "PRIVATE", customerName: "PRIVATE", rating: 4 },
  ],
  stats: {
    rating: 4,
    completedAppointments: 78,
    serviceCount: 1,
    barberCount: 0,
  },
};
const input = { data, hours: { todayLabel: "", weekly: [] } } satisfies Data;
afterEach(() => {
  vi.unstubAllGlobals();
});
it("incluye solo contenido público y testimonios autorizados", () => {
  const draft = {
    ...site,
    library: ["https://example.org/PRIVATE"],
    testimonials: [
      { customerName: "Ana", comment: "Buena atención", rating: 5 },
    ],
    media: {
      "service-PRIVATE": [{ image: "https://example.org/a", title: "Foto" }],
      "barber-hidden": [
        { image: "https://example.org/PRIVATE", title: "Otra" },
      ],
    },
  };
  const x = proposal(input, draft, false);
  expect(JSON.stringify(x)).not.toContain("PRIVATE");
  expect(x.site.media["service-1"][0].title).toBe("Foto");
  expect(x.site.testimonials).toBeNull();
  expect(proposal(input, draft, true).site.testimonials).toHaveLength(1);
  expect(
    proposal(input, { ...draft, hidden: ["reviews"] }, true).site.testimonials,
  ).toBeNull();
});
it("rechaza enlaces privados y archivos que no son imágenes", async () => {
  for (const logoUrl of [
    "https://localhost/abc",
    "https://example.org/?token=123",
    "https://192.168.0.1/a",
  ]) {
    await expect(
      makeZip(proposal(input, { ...site, logoUrl }, false)),
    ).rejects.toThrow();
  }
  vi.stubGlobal("fetch", async () => new Response("html"));
  await expect(
    makeZip(
      proposal(
        input,
        { ...site, logoUrl: "/api/fotos/" + "a".repeat(25) },
        false,
      ),
    ),
  ).rejects.toThrow();
});
it("genera ZIP sin rutas internas ni scripts inyectados", async () => {
  vi.stubGlobal(
    "fetch",
    async () =>
      new Response("demo", { headers: { "Content-Type": "text/javascript" } }),
  );
  const zip = unzipSync(await makeZip(proposal(input, site, false)));
  expect(Object.keys(zip).sort()).toEqual([
    "_headers",
    "app.css",
    "app.js",
    "carta.js",
    "index.html",
  ]);
  expect(strFromU8(zip["carta.js"])).not.toMatch(/PRIVATE|<\/script>/);
  expect(strFromU8(zip["index.html"])).toContain("noindex");
});

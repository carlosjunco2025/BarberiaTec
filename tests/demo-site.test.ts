import { expect, it } from "vitest";
import { compatible, demoSite } from "../src/lib/demo-site";
import { sample } from "../src/lib/pilot";
import { siteSchema } from "../src/lib/site";
import { presets } from "../src/app/plataforma/ventas/estudio/presets";

it.each(presets)("genera una portada válida para $label", ({ data }) => {
  const config = sample.parse({ ...data, address: "Av. Lima 123" });
  const site = siteSchema.parse(demoSite(config));
  expect(site.title).toBe(config.title);
  expect(site.primaryColor).toBe(config.color);
  expect(site.address).toBe(config.address);
  expect(site.slides).toHaveLength(3);
});
it("mantiene propuestas anteriores y valida el plan y las plazas", () => {
  const data = sample.parse({
    theme: "neon",
    staff: 3,
    logo: "",
    color: "#12abff",
    services: [{ name: "Corte", price: 25, durationMin: 20 }],
  });
  expect(demoSite(data).title).toBe("Tu estilo.");
  expect(compatible(3, 1, data)).toBe(false);
  expect(compatible(2, 2, data)).toBe(false);
  expect(compatible(3, 2, data)).toBe(true);
  for (const bad of [
    { cover: 3 },
    { title: " " },
    { intro: "a".repeat(221) },
    { services: [{ ...data.services[0], category: "OTRO" }] },
  ])
    expect(sample.safeParse({ ...data, ...bad }).success).toBe(false);
});

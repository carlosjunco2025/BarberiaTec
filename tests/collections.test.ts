import { describe, expect, it } from "vitest";
import {
  getSite,
  levelFor,
  siteSchema,
  planIssue,
  snapshots,
  templates,
  type Template,
} from "../src/lib/site";
const shop = {
  logoUrl: null,
  primaryColor: "#315e45",
  address: null,
  instagram: null,
  facebook: null,
  mapsUrl: null,
};
const site = getSite(shop);
describe("Plantillas de barbería", () => {
  it("mantiene los tres diseños anteriores y completa las preferencias ausentes", () => {
    for (const theme of ["studio", "editorial", "cinema"]) {
      const saved = {
        ...site,
        theme,
        font: undefined,
        order: undefined,
        video: undefined,
        motion: undefined,
      };
      const parsed = siteSchema.parse(saved);
      expect(parsed.order).toEqual(site.order);
      expect(getSite(shop, JSON.stringify(saved)).theme).toEqual(theme);
    }
  });
  it("limita las seis plantillas en el servidor por plan", () => {
    expect(
      ["Inicio", "Equipo", "Estudio"].map(
        (p) =>
          (Object.keys(templates) as Template[]).filter(
            (theme) => !planIssue({ ...site, theme }, levelFor(p)),
          ).length,
      ),
    ).toEqual([2, 4, 6]);
    expect(planIssue({ ...site, whiteLabel: true }, 1)).toBeTruthy();
    expect(planIssue({ ...site, motion: "dynamic" }, 1)).toBeTruthy();
    expect(planIssue({ ...site, font: "serif" }, 0)).toBeTruthy();
    expect(
      planIssue({ ...site, order: [...site.order].reverse() }, 0),
    ).toBeTruthy();
  });
  it("rechaza secciones duplicadas, vídeos no seguros y opciones desconocidas", () => {
    for (const patch of [
      { order: site.order.map(() => "team") },
      { order: site.order.slice(1) },
      { video: "javascript:foo" },
      { theme: "custom" },
      { motion: "loud" },
    ])
      expect(siteSchema.safeParse({ ...site, ...patch }).success).toBe(false);
  });
  it("mantiene privado el historial y descarta versiones inyectadas", () => {
    const history = [{ at: new Date().toISOString(), site }];
    const raw = JSON.stringify({ ...site, history });
    expect(getSite(shop, raw)).not.toHaveProperty("history");
    expect(siteSchema.parse(JSON.parse(raw))).not.toHaveProperty("history");
    expect(snapshots(raw)).toEqual(history);
    expect(snapshots(null)).toEqual([]);
  });
});

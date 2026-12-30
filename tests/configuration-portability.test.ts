import { describe, expect, it } from "vitest";
import {
  catalogNameConflicts, catalogTransferSchema, duplicateScheduledNames, matchSchedules, sameCatalogNames,
} from "../src/lib/configuration-portability";

const shift = {
  barberName: "Carlos", dayOfWeek: 1, startTime: "09:00", endTime: "13:00",
  breakStart: null, breakEnd: null,
};

describe("configuración portátil", () => {
  it("solo asocia catálogos con los mismos nombres únicos", () => {
    expect(sameCatalogNames([{ name: "Corte" }], [{ name: " corte " }])).toBe(true);
    expect(sameCatalogNames([{ name: "Corte" }], [{ name: "Barba" }])).toBe(false);
    expect(sameCatalogNames([{ name: "Corte" }, { name: "corte" }], [{ name: "Corte" }])).toBe(false);
  });
  it("detects ambiguous source barbers before exporting schedules", () => {
    expect(duplicateScheduledNames([
      { displayName: "Ana", schedules: [shift] },
      { displayName: " ana ", schedules: [] },
    ])).toEqual(["Ana"]);
  });

  it("matches schedules by unique display name", () => {
    const result = matchSchedules([shift], [{ id: "new", displayName: " carlos " }]);
    expect(result.errors).toEqual([]);
    expect(result.rows[0].barberId).toBe("new");
  });

  it("reports missing, ambiguous and overlapping schedules", () => {
    expect(matchSchedules([shift], []).errors).toHaveLength(1);
    expect(matchSchedules([shift], [
      { id: "a", displayName: "Carlos" }, { id: "b", displayName: "Carlos" },
    ]).errors).toHaveLength(1);
    expect(matchSchedules([shift, { ...shift, startTime: "12:00", endTime: "15:00" }],
      [{ id: "a", displayName: "Carlos" }]).errors).toHaveLength(1);
  });

  it("rejects inconsistent hours and detects repeated names", () => {
    const empty = { services: [], products: [], schedules: [] };
    expect(catalogTransferSchema.safeParse({
      ...empty, schedules: [{ ...shift, breakStart: "14:00", breakEnd: "15:00" }],
    }).success).toBe(false);
    const product = { name: "Cera", priceCents: 1200, lowStockAlert: 3, visible: true, imageUrl: null };
    expect(catalogNameConflicts({ ...empty, products: [product, { ...product, name: "cera" }] }))
      .toEqual(["Producto repetido · cera"]);
  });
});

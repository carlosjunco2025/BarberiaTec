import { describe, expect, it } from "vitest";
import { healthReport } from "../src/server/health";

describe("Supervisión de disponibilidad", () => {
  it("informa estado del esquema y presupuesto sin exponer secretos", () => {
    const report = healthReport({
      schemaReady: true,
      dbSizeMb: 128.46,
      dbBudgetMb: 500,
      mode: "production",
      https: true,
      commit: "0a6c0315edfca132a878427b66ec063d5ee74bfe",
    });
    expect(report.ok).toBe(true);
    expect(report.status).toBe("ok");
    expect(report.commit).toBe("0a6c0315edfc");
    expect(report.storage).toEqual({
      sizeMb: 128.5,
      budgetMb: 500,
      withinBudget: true,
    });
    expect(JSON.stringify(report)).not.toMatch(
      /postgresql:|password|secret|token|@/i,
    );
  });

  it("marca degradación cuando falta el esquema o se excede el presupuesto", () => {
    const degraded = healthReport({ schemaReady: false });
    expect(degraded.ok).toBe(false);
    expect(degraded.status).toBe("degraded");
    expect(degraded.storage).toBeNull();
    const over = healthReport({
      schemaReady: true,
      dbSizeMb: 501,
      dbBudgetMb: 500,
    });
    expect(over.storage?.withinBudget).toBe(false);
  });

  it("descarta valores inválidos y commits que no sean hashes", () => {
    const report = healthReport({
      schemaReady: true,
      dbSizeMb: Number.NaN,
      dbBudgetMb: -1,
      commit: "https://github.com/privado/repo",
      https: false,
    });
    expect(report.commit).toBe("unknown");
    expect(report.storage).toBeNull();
    expect(report.https).toBe(false);
  });
});

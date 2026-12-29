export type HealthInput = {
  schemaReady: boolean;
  dbSizeMb?: number | null;
  dbBudgetMb?: number | null;
  mode?: string;
  https?: boolean;
  commit?: string;
  preview?: boolean;
};

const round = (n: number) => Math.round(n * 10) / 10;

/** Informe público de disponibilidad: nunca incluye URLs, secretos ni datos de clientes. */
export function healthReport(input: HealthInput) {
  const budget =
    typeof input.dbBudgetMb === "number" &&
    Number.isFinite(input.dbBudgetMb) &&
    input.dbBudgetMb > 0
      ? round(input.dbBudgetMb)
      : null;
  const size =
    typeof input.dbSizeMb === "number" &&
    Number.isFinite(input.dbSizeMb) &&
    input.dbSizeMb >= 0
      ? round(input.dbSizeMb)
      : null;
  const commit =
    typeof input.commit === "string" && /^[a-f0-9]{7,40}$/i.test(input.commit)
      ? input.commit.slice(0, 12)
      : "unknown";
  const storageWithinBudget =
    budget === null || size === null ? null : size <= budget;
  return {
    ok: input.schemaReady,
    status: input.schemaReady ? "ok" : "degraded",
    mode: input.mode === "production" ? "production" : "development",
    https: !!input.https,
    preview: !!input.preview,
    commit,
    storage:
      budget === null && size === null
        ? null
        : { sizeMb: size, budgetMb: budget, withinBudget: storageWithinBudget },
    checkedAt: new Date().toISOString(),
  };
}

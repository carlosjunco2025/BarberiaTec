import type { ServiceCategory } from "@prisma/client";

const labels = {
  CORTE: "Cortes",
  BARBA: "Barba",
  COMBO: "Combos",
  PEINADO: "Peinados",
  COLOR: "Color",
  NINOS: "Niños",
} satisfies Record<ServiceCategory, string>;

export const categoryLabels: Record<string, string | undefined> = labels;

export const categoryOptions = Object.entries(labels).map(
  ([value, label]) => {
    return { value, label };
  }
);
import type { Sample } from "@/lib/pilot";
type Line = Sample["services"][number];
function preset(
  theme: Sample["theme"],
  color: string,
  cover: number,
  title: string,
  highlight: string,
  intro: string,
  lines: [string, number, number, Line["category"]?][],
): Sample {
  return {
    theme,
    color,
    cover,
    title,
    highlight,
    intro,
    logo: "",
    staff: 1,
    services: lines.map(([name, price, durationMin, category = "CORTE"]) => ({
      name,
      price,
      durationMin,
      category,
    })),
  };
}
export const presets = [
  {
    label: "Base",
    data: preset(
      "obsidian",
      "#e1b879",
      0,
      "Tu estilo.",
      "Tu horario.",
      "Elige tu servicio y encuentra la hora que mejor te queda.",
      [
        ["Corte clásico", 30, 30],
        ["Corte y barba", 45, 45, "COMBO"],
      ],
    ),
  },
  {
    label: "Barber Kings 36",
    data: preset(
      "heritage",
      "#e5c368",
      0,
      "El oficio de",
      "un buen corte.",
      "De la tijera a la toalla caliente. Elige cómo quieres salir de la silla.",
      [
        ["Corte de cabello", 25, 30],
        ["Diseño de barba", 15, 20, "BARBA"],
        ["Afeitado con toalla caliente", 25, 30, "BARBA"],
      ],
    ),
  },
  {
    label: "Celebrity",
    data: preset(
      "obsidian",
      "#ffdb57",
      0,
      "Tiempo",
      "para ti.",
      "Corte, lavado y peinado con exfoliación facial, masaje y bebida de cortesía.",
      [["Pack exclusivo Celebrity", 60, 60, "COMBO"]],
    ),
  },
  {
    label: "Steff Barber Studio",
    data: preset(
      "nordic",
      "#1a55b4",
      2,
      "Clásico",
      "o fade.",
      "Compara los precios y elige una hora sin crear una cuenta.",
      [
        ["Corte clásico", 15, 30],
        ["Corte fade", 20, 40],
        ["Mascarilla", 8, 15],
        ["Cejas", 5, 10],
      ],
    ),
  },
  {
    label: "Tazmania Barber Shop",
    data: preset(
      "urban",
      "#ff7844",
      1,
      "Corte, cejas",
      "y actitud.",
      "Completa tu corte con perfilado de cejas, lavado y peinado en una sola visita.",
      [
        ["Corte + cejas, lavado y peinado", 25, 45, "COMBO"],
        ["Arreglo de barba", 15, 20, "BARBA"],
        ["Tratamiento facial", 20, 20],
      ],
    ),
  },
  {
    label: "Kifone Barbershop",
    data: preset(
      "neon",
      "#b6fa74",
      2,
      "Tu turno,",
      "a tu ritmo.",
      "Elige un servicio y revisa las horas libres sin esperar una respuesta por chat.",
      [
        ["Corte de cabello", 25, 30],
        ["Corte y barba", 40, 45, "COMBO"],
        ["Perfilado de barba", 15, 20, "BARBA"],
      ],
    ),
  },
];

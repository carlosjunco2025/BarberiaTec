import { z } from "zod";
export const stages = {
  contact: "Contactados",
  interest: "Interesados",
  demo: "Demostración",
  trial: "En prueba",
  won: "Clientes",
  lost: "Descartados",
};
export const stage = z.enum([
  "contact",
  "interest",
  "demo",
  "trial",
  "won",
  "lost",
]);
export const sample = z.object({
  theme: z.enum([
    "obsidian",
    "urban",
    "nordic",
    "heritage",
    "neon",
    "executive",
  ]),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  logo: z.string().max(900000),
  title: z.string().trim().min(1).max(34).optional(),
  highlight: z.string().trim().min(1).max(34).optional(),
  intro: z.string().trim().min(1).max(220).optional(),
  address: z.string().trim().max(220).optional(),
  cover: z.number().int().min(0).max(2).optional(),
  staff: z.number().int().min(1).max(100),
  services: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(80),
        category: z
          .enum(["CORTE", "PEINADO", "BARBA", "COMBO", "COLOR", "NINOS"])
          .optional(),
        price: z.number().positive().max(99999).multipleOf(0.01),
        durationMin: z.number().int().min(5).max(480),
      }),
    )
    .min(1)
    .max(15),
});
export type Sample = z.infer<typeof sample>;
export type Card = {
  id: string;
  name: string;
  phone: string;
  cents: number;
  notes: string;
  stage: string;
  next: string;
  reason: string;
  url: string;
  expires: string;
  version: string;
  linked: boolean;
};
export function signals(p: {
  team: number;
  total: number;
  done: number;
  days: number;
  idle: number;
  hours: boolean;
}) {
  return [
    !p.hours && "Faltan horarios",
    !p.total && "Sin reservas",
    p.days <= 3 && p.days > 0 && "Vence pronto",
    p.idle >= 5 && "Sin actividad reciente",
    p.hours && p.done >= 3 && p.idle < 5 && "Lista para renovar",
    p.days <= 0 && "Prueba vencida",
  ].filter((x): x is string => !!x);
}
export function link(phone: string, text: string) {
  const n = phone.replace(/\D/g, "");
  return (
    "https://wa.me/" +
    (/^9\d{8}$/.test(n) ? "51" + n : n) +
    "?text=" +
    encodeURIComponent(text)
  );
}

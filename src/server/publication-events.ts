import type { Prisma, PrismaClient } from "@prisma/client";

export type PublicationOutcome = "ok" | "conflict" | "failed" | "paused" | "resumed";
const labels: Record<PublicationOutcome, string> = {
  ok: "Publicación completada",
  conflict: "Publicación detenida por conflicto",
  failed: "Publicación fallida",
  paused: "Publicación en mantenimiento",
  resumed: "Publicación reactivada",
};

export function publicationEventLabel(detail: string) {
  const [key, revision] = detail.split(" · ");
  const outcome = key.replace("site.publication.", "") as PublicationOutcome;
  const label = Object.hasOwn(labels, outcome) ? labels[outcome] : "Actividad de publicación";
  return revision ? label + " · " + revision : label;
}

export function recordPublicationEvent(
  db: Prisma.TransactionClient | PrismaClient,
  shopId: string,
  outcome: PublicationOutcome,
  revision?: number,
) {
  return db.platformEvent.create({ data: {
    actor: "Editor web",
    shopId,
    detail: "site.publication." + outcome + (revision === undefined ? "" : " · revisión " + revision),
  } });
}

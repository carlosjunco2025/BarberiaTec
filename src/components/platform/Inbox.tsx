import { prisma } from "@/lib/prisma";
import CaseForm from "./CaseForm";
import Link from "next/link";
export default async function Inbox({
  shopId,
  page,
}: {
  shopId?: string;
  page?: string;
}) {
  const n = Math.min(10000, Math.max(1, parseInt(page || "1") || 1));
  const items = await prisma.supportCase.findMany({
    where: shopId ? { shopId } : {},
    orderBy: [{ closed: "asc" }, { updatedAt: "desc" }, { id: "asc" }],
    skip: (n - 1) * 10,
    take: 11,
    select: {
      id: true,
      subject: true,
      message: true,
      reply: true,
      closed: true,
      createdAt: true,
      shop: { select: { name: true } },
    },
  });
  const attachments = items.length
    ? await prisma.supportCase.findMany({
        where: { id: { in: items.map((i) => i.id) }, image: { not: null } },
        select: { id: true },
      })
    : [];
  return (
    <section className="desk22" id="bandeja">
      <h2>{shopId ? "Mis solicitudes" : "Ventas y soporte"}</h2>
      {!items.length && <p>Sin solicitudes en esta página.</p>}
      {items.slice(0, 10).map((i) => (
        <details key={i.id}>
          <summary>
            {i.closed ? "Resuelto" : "Pendiente"} · {i.shop?.name || "Ventas"} ·{" "}
            {i.subject}
          </summary>
          <small>
            {i.createdAt.toLocaleString("es-PE", { timeZone: "America/Lima" })}
          </small>
          <p>{i.message}</p>
          {attachments.some((a) => a.id === i.id) && (
            <a
              href={"/api/admin/support?id=" + i.id}
              target="_blank"
              rel="noreferrer"
            >
              Ver captura ↗
            </a>
          )}
          {i.closed ? (
            <p>Respuesta · {i.reply}</p>
          ) : (
            !shopId && <CaseForm id={i.id} />
          )}
        </details>
      ))}
      {n > 1 && <Link href={"?casos=" + (n - 1) + "#bandeja"}>Anterior</Link>}
      {items.length > 10 && (
        <Link href={"?casos=" + (n + 1) + "#bandeja"}>Siguiente</Link>
      )}
    </section>
  );
}

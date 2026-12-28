import Link from "next/link";
import { prisma } from "@/lib/prisma";
export default async function AccessAlert({
  id,
  central = false,
}: {
  id: string;
  central?: boolean;
}) {
  const recent = await prisma.deviceAccess.findMany({
    where: {
      userId: id,
      createdAt: { gte: new Date(new Date().getTime() - 86400000) },
      alert: { in: ["Intento fallido", "Acceso con código de recuperación"] },
    },
    select: { alert: true },
    take: 20,
  });
  if (!recent.length) return null;
  return (
    <Link
      style={{
        display: "block",
        background: "#362816",
        borderLeft: "3px solid #eab868",
        color: "#ffdfa7",
        padding: "12px 16px",
        marginBottom: 18,
        fontSize: 14,
      }}
      href={central ? "/cuenta" : "/admin/cuenta"}
    >
      Seguridad ·{" "}
      {recent.some((r) => r.alert === "Acceso con código de recuperación")
        ? "Se usó un código de recuperación"
        : "Hubo intentos de acceso fallidos"}{" "}
      en las últimas 24 h. Revisar sesiones ↗
    </Link>
  );
}

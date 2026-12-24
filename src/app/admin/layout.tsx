import { addDays } from "date-fns";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ready } from "@/server/saas";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { Navigation } from "./controls";
import "./panel.css";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireAdmin();
  if (!auth?.barbershopId) redirect("/suscripcion");
  const shop = await prisma.barbershop.findUniqueOrThrow({
    where: { id: auth.barbershopId },
  });
  const sub =
    auth.role === "OWNER" && (await ready())
      ? await prisma.subscription.findUnique({
          where: { barbershopId: shop.id },
        })
      : null;
  return (
    <div className="desk">
      <Navigation
        shop={shop.name}
        slug={shop.slug}
        owner={auth.role !== "RECEPTION"}
      />
      <main>
        {sub &&
          (sub.trial ||
            sub.cancelAtEnd ||
            sub.endsAt <= addDays(new Date(), 5)) && (
            <Link
              className="block mb-5 rounded-lg border border-[var(--border)] px-4 py-3 text-sm text-[var(--accent)]"
              href="/suscripcion"
            >
              {sub.cancelAtEnd
                ? "Baja programada"
                : sub.trial
                  ? "Prueba gratuita"
                  : "Próxima renovación"}{" "}
              · {sub.endsAt.toLocaleDateString("es-PE")} · Gestionar suscripción
              →
            </Link>
          )}
        {children}
      </main>
    </div>
  );
}

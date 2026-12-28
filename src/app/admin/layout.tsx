import AccessAlert from "@/components/platform/AccessAlert";
import { Notices } from "./Notices";
import { addDays } from "date-fns";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ready } from "@/server/saas";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { Navigation } from "./controls";
import "./panel.css";
import "./studio.css";
import "./mobile.css";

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
    <Notices scope={shop.id + "." + auth.session.user!.id}>
      <div className="desk">
        <Navigation
          shop={shop.name}
          slug={shop.slug}
          owner={auth.role !== "RECEPTION"}
        />
        <main id="panel-main">
          <AccessAlert id={auth.session.user.id} />
          {sub &&
            (sub.trial ||
              sub.cancelAtEnd ||
              sub.endsAt <= addDays(new Date(), 5)) && (
              <Link className="plan-note studio-plan" href="/suscripcion">
                {sub.cancelAtEnd
                  ? "Baja programada"
                  : sub.trial
                    ? "Prueba gratuita"
                    : "Próxima renovación"}{" "}
                · {sub.endsAt.toLocaleDateString("es-PE")} · Ver plan ↗
              </Link>
            )}
          {children}
        </main>
      </div>
    </Notices>
  );
}

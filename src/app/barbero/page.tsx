import { enabled } from "@/server/saas";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { format, addDays } from "date-fns";
import { money, selected, type Query } from "../admin/common";
import Link from "next/link";
import { Exit } from "../cuenta/password";

export default async function BarberPage({ searchParams }: Query) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "BARBER") redirect("/login");
  if (!session.user.barbershopId || !(await enabled(session.user.barbershopId)))
    redirect("/suscripcion");
  const date = selected((await searchParams).date),
    start = new Date(date + "T00:00:00");
  const b = await prisma.barber.findFirst({
    where: { userId: session.user.id, active: true, user: { role: "BARBER" } },
    include: {
      appointments: {
        where: { startAt: { gte: start, lt: addDays(start, 1) } },
        orderBy: { startAt: "asc" },
        include: {
          service: true,
          customer: { select: { name: true, preferences: true } },
        },
      },
    },
  });
  if (!b) redirect("/login");
  const completed = b.appointments.filter((a) => a.status === "COMPLETED");
  return (
    <main className="max-w-3xl mx-auto w-full p-6 space-y-5">
      <div className="flex gap-5 text-sm">
        <Link href="/cuenta">Mi cuenta</Link>
        <Exit />
      </div>
      <h1 className="text-4xl">Agenda de {b.displayName}</h1>
      <form className="flex gap-2">
        <input
          name="date"
          aria-label="Fecha"
          type="date"
          className="input"
          defaultValue={date}
        />
        <button className="btn-primary">Consultar</button>
      </form>
      <p>
        {completed.length} servicios completados · Comisión{" "}
        {money(completed.reduce((n, a) => n + Number(a.commissionAmt), 0))}
      </p>
      {!b.appointments.length && <p>Sin citas en esta fecha.</p>}
      {b.appointments.map((a) => (
        <article key={a.id} className="card p-4">
          <b>
            {format(a.startAt, "HH:mm")} · {a.customer.name}
          </b>
          <p>
            {a.service.name} ·{" "}
            {
              {
                PENDING: "Pendiente",
                CONFIRMED: "Confirmada",
                CANCELLED: "Cancelada",
                COMPLETED: "Completada",
                NO_SHOW: "No asistió",
              }[a.status]
            }
          </p>
          <p>{a.customer.preferences}</p>
        </article>
      ))}
    </main>
  );
}

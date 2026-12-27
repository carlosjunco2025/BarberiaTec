import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pen } from "@/server/saas";

export async function GET(req: Request) {
  const session = await auth();
  const user = session?.user?.id
    ? await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { role: true, barbershopId: true },
      })
    : null;
  const central = user?.role === "SUPER_ADMIN" && !user.barbershopId;
  if (!central && !(user?.role === "OWNER" && user.barbershopId))
    return new Response(null, { status: 403 });
  const id = new URL(req.url).searchParams.get("id") || "";
  const bill = await prisma.billingOrder.findFirst({
    where: {
      id,
      state: "PAID",
      ...(!central ? { barbershopId: user!.barbershopId! } : {}),
    },
    include: {
      subscription: { select: { barbershop: { select: { name: true } } } },
    },
  });
  if (!bill?.paidAt || !bill.receipt)
    return new Response(null, { status: 404 });
  const lines = [
    "BarberiaTec · Constancia interna de suscripción",
    "Orden " + bill.id,
    bill.subscription.barbershop.name,
    "Plan mensual " + bill.planName + " · " + bill.seats + " plazas",
    pen(bill.cents) + " PEN",
    "Referencia " + bill.receipt,
    bill.paidAt.toLocaleString("es-PE", { timeZone: "America/Lima" }) +
      " (Lima)",
    "Sin valor tributario. No sustituye a una boleta o factura.",
  ];
  return new Response(
    lines.map((l) => l.replace(/[\r\n]/g, " ")).join("\r\n"),
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition":
          'attachment; filename="BarberiaTec-' + bill.id + '.txt"',
        "Cache-Control": "private, no-store",
      },
    },
  );
}

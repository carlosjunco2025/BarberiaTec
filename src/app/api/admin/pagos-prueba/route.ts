import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { loopback, quota } from "@/server/guard";
import { input, runTest } from "@/server/peru-test";
export async function POST(req: Request) {
  const fail = (error: string, status: number) =>
    Response.json({ error }, { status });
  if (
    !loopback() ||
    req.headers.get("origin") !== new URL(process.env.NEXTAUTH_URL!).origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("Solo disponible en el panel local.", 403);
  const account = await requireAdmin();
  if (account?.role !== "OWNER") return fail("Solo propietarios.", 403);
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Solicitud incorrecta.", 400);
  const d = parsed.data,
    barbershopId = account.barbershopId;
  const sub =
    d.provider === "taypi"
      ? await prisma.subscription.findUnique({
          where: { barbershopId },
          include: { plan: true },
        })
      : null;
  const service =
    d.provider === "culqi" && d.service
      ? await prisma.service.findFirst({
          where: { id: d.service, barbershopId, visible: true },
        })
      : null;
  const cents = sub?.plan.cents ?? service?.price.mul(100).toNumber();
  if (!cents) return fail("Selecciona una tarifa disponible.", 404);
  if (!(await quota("peru-test:" + barbershopId, 40, 60)))
    return fail("Espera un minuto.", 429);
  if (
    !d.payment &&
    d.mode === "sandbox" &&
    !(await quota("peru-attempt:" + barbershopId + d.attempt, 1, 86400))
  )
    return fail(
      "Intento repetido. Consulta el panel de pruebas del proveedor.",
      409,
    );
  try {
    return Response.json(await runTest(d, cents, barbershopId), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return fail(
      "Sin confirmación. Revisa las claves, el importe y el estado en el panel de pruebas antes de repetir.",
      502,
    );
  }
}

import { requireAdmin } from "@/lib/admin";
import { Rule } from "@/server/saas";
import { loopback, quota } from "@/server/guard";
import { labInput as input, operate } from "@/server/payment-lab";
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

  if (!(await quota("peru-test:" + barbershopId, 60, 60)))
    return fail("Espera un minuto.", 429);
  try {
    return Response.json(
      await operate(d, barbershopId, account.session.user!.id!),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    if (e instanceof Rule)
      return fail(
        e.message,
        e.message === "Selecciona una tarifa disponible." ? 404 : 409,
      );
    return fail("No se pudo completar la prueba.", 500);
  }
}

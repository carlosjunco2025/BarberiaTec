import { requireAdmin } from "@/lib/admin";
import { answer } from "@/server/assistant";
import { quota } from "@/server/guard";
import { topics } from "@/lib/assistant";
import { z } from "zod";
const schema = z
  .object({
    question: z.string().trim().min(2).max(200),
    last: z.enum(topics).optional(),
  })
  .strict();
export async function POST(req: Request) {
  const fail = (error: string, status: number) =>
    Response.json({ error }, { status });
  if (
    req.headers.get("origin") !==
      new URL(process.env.NEXTAUTH_URL || req.url).origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("Sin acceso", 403);
  const user = await requireAdmin();
  if (!user || user.role === "RECEPTION")
    return fail("Se requiere acceso de administración.", 403);
  if (!(await quota("assistant:" + user.session.user!.id, 30, 60)))
    return fail("Espera un minuto para seguir consultando.", 429);
  const data = schema.safeParse(await req.json().catch(() => null));
  if (!data.success)
    return fail("Escribe una pregunta de 2 a 200 caracteres.", 400);
  try {
    return Response.json(
      await answer(user.barbershopId, data.data.question, data.data.last),
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return fail("No se pudieron consultar los datos. Inténtalo de nuevo.", 500);
  }
}

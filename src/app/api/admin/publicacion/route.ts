import { z } from "zod";
import { requireAdmin } from "@/lib/admin";
import { setMaintenanceMode } from "@/server/publication-mode";

const body = z.object({ maintenanceMode: z.boolean() });

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth?.barbershopId || auth.role !== "OWNER") return new Response(null, { status: 403 });
  const input = body.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "Estado inválido." }, { status: 400 });
  return Response.json(await setMaintenanceMode(auth.barbershopId, input.data.maintenanceMode));
}

import { requireAdmin } from "@/lib/admin";
import { membershipMovements } from "@/server/membership-lists";
import { invalidListQuery, parseListQuery } from "@/server/pagination";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (!auth?.barbershopId || auth.role === "RECEPTION") return new Response(null, { status: 403 });
  const params = new URL(req.url).searchParams;
  const query = parseListQuery(params);
  const tipo = params.get("tipo");
  const { id } = await context.params;
  if (!query.success) return invalidListQuery();
  if (!id || id.length > 80 || (tipo !== "pagos" && tipo !== "usos")) return new Response(null, { status: 400 });
  const result = await membershipMovements(auth.barbershopId, id, tipo, query.data);
  if (!result) return new Response(null, { status: 404 });
  return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
}

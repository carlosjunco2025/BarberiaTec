import { requireAdmin } from "@/lib/admin";
import { customerHistory } from "@/server/customer-lists";
import { invalidListQuery, parseListQuery } from "@/server/pagination";

export async function GET(req: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if (!auth?.barbershopId) return new Response(null, { status: 403 });
  const query = parseListQuery(new URL(req.url).searchParams);
  if (!query.success) return invalidListQuery();
  const { id } = await context.params;
  if (!id || id.length > 80) return new Response(null, { status: 400 });
  const result = await customerHistory(auth.barbershopId, id, query.data);
  if (!result) return new Response(null, { status: 404 });
  return Response.json(result, { headers: { "Cache-Control": "private, no-store" } });
}

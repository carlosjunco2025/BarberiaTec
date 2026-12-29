import { requireAdmin } from "@/lib/admin";
import { listCustomers } from "@/server/customer-lists";
import { invalidListQuery, parseListQuery } from "@/server/pagination";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if (!auth?.barbershopId) return new Response(null, { status: 403 });
  const query = parseListQuery(new URL(req.url).searchParams);
  if (!query.success) return invalidListQuery();
  return Response.json(await listCustomers(auth.barbershopId, query.data), {
    headers: { "Cache-Control": "private, no-store" },
  });
}

import { requireAdmin } from "@/lib/admin";
import { catalogTransferSchema } from "@/lib/configuration-portability";
import { ConfigurationExportError, exportConfiguration, importCatalog } from "@/server/configuration-transfer";

export const dynamic = "force-dynamic";
export async function GET() {
  const auth = await requireAdmin();
  if (!auth?.barbershopId || auth.role === "RECEPTION") return new Response(null, { status: 403 });
  try {
    const bundle = await exportConfiguration(auth.barbershopId);
    return Response.json(bundle, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof ConfigurationExportError) return Response.json({ error: error.message }, { status: 409 });
    throw error;
  }
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth?.barbershopId || auth.role !== "OWNER") return new Response(null, { status: 403 });
  const parsed = catalogTransferSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "El catálogo no tiene un formato compatible." }, { status: 400 });
  const result = await importCatalog(auth.barbershopId, parsed.data);
  return Response.json(result, { status: result.ok ? 200 : 409 });
}

import { requireAdmin } from "@/lib/admin";
import { catalogTransferSchema } from "@/lib/configuration-portability";
import { ConfigurationExportError, completeCatalog, exportConfiguration, importCatalog } from "@/server/configuration-transfer";
import { z } from "zod";

const input = z.union([
  catalogTransferSchema,
  z.object({ mode: z.literal("complete"), catalog: catalogTransferSchema }),
]);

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
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "El catálogo no tiene un formato compatible." }, { status: 400 });
  const result = "mode" in parsed.data
    ? await completeCatalog(auth.barbershopId, parsed.data.catalog)
    : await importCatalog(auth.barbershopId, parsed.data);
  return Response.json(result, { status: result.ok ? 200 : 409 });
}

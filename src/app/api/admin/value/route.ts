import { requireAdmin } from "@/lib/admin";
import { valueReport } from "@/server/value";
import { valuePdf } from "@/lib/value-pdf";
export async function GET() {
  const a = await requireAdmin();
  if (!a || a.role === "RECEPTION") return new Response(null, { status: 403 });
  return new Response(valuePdf(await valueReport(a.barbershopId)), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'attachment; filename="BarberiaTec-valor.pdf"',
      "Cache-Control": "private, no-store",
    },
  });
}

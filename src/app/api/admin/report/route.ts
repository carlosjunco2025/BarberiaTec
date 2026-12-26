import { requireAdmin } from "@/lib/admin";
import { report, reportMonth } from "@/server/report";
import { workbook } from "@/server/xlsx";
export async function GET(req: Request) {
  const a = await requireAdmin();
  if (!a?.barbershopId || a.role === "RECEPTION")
    return new Response(null, { status: 403 });
  const month = reportMonth(
    new URL(req.url).searchParams.get("month") ?? undefined,
  );
  const data = await report(a.barbershopId, month);
  return new Response(new Uint8Array(workbook(data.sheets)), {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition":
        'attachment; filename="BarberiaTec-' + month + '.xlsx"',
    },
  });
}

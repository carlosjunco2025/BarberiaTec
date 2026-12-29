import { checkDatabase } from "@/server/db-health";
import { loopback } from "@/server/guard";
import { healthReport } from "@/server/health";

export const dynamic = "force-dynamic";

export async function GET() {
  const schemaReady = await checkDatabase();
  const origin = process.env.NEXTAUTH_URL || "";
  const report = healthReport({
    schemaReady,
    dbSizeMb: null,
    dbBudgetMb: Number(process.env.BT_DB_BUDGET_MB) || null,
    mode: process.env.NODE_ENV,
    https: /^https:\/\//.test(origin) && !loopback(),
    commit: process.env.TRIMLY_COMMIT,
    preview: process.env.TRIMLY_PREVIEW === "on",
  });
  return Response.json(report, {
    status: report.ok ? 200 : 503,
    headers: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

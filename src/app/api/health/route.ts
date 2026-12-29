import { prisma } from "@/lib/prisma";
import { loopback } from "@/server/guard";
import { healthReport } from "@/server/health";

export const dynamic = "force-dynamic";

export async function GET() {
  let schemaReady = false;
  let dbSizeMb: number | null = null;
  try {
    const [row] = await prisma.$queryRaw<
      { ok: boolean; sizeMb: number | null }[]
    >`SELECT to_regclass('"PilotRun"') IS NOT NULL AND to_regclass('"Attribution"') IS NOT NULL AND to_regclass('"Prospect"') IS NOT NULL AND to_regclass('"AccountFactor"') IS NOT NULL AND to_regclass('"DeviceAccess"') IS NOT NULL AND to_regclass('"SupportCase"') IS NOT NULL AND to_regclass('"LaunchDay"') IS NOT NULL AND to_regclass('"RequestQuota"') IS NOT NULL AND to_regclass('"Subscription"') IS NOT NULL AND to_regclass('"CommercialPlan"') IS NOT NULL AND to_regclass('"WalkIn"') IS NOT NULL AND to_regclass('"WalkInDesk"') IS NOT NULL AND to_regclass('"Activation"') IS NOT NULL AS ok,
      (pg_database_size(current_database()) / 1048576.0)::float8 AS "sizeMb"`;
    schemaReady = !!row?.ok;
    dbSizeMb = row?.sizeMb ?? null;
  } catch {}
  const origin = process.env.NEXTAUTH_URL || "";
  const report = healthReport({
    schemaReady,
    dbSizeMb,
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

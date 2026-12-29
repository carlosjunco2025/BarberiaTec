import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";
export async function GET() {
  let ok = false;
  try {
    const [row] = await prisma.$queryRaw<
      { ok: boolean }[]
    >`SELECT to_regclass('"PilotRun"') IS NOT NULL AND to_regclass('"Attribution"') IS NOT NULL AND to_regclass('"Prospect"') IS NOT NULL AND to_regclass('"AccountFactor"') IS NOT NULL AND to_regclass('"DeviceAccess"') IS NOT NULL AND to_regclass('"SupportCase"') IS NOT NULL AND to_regclass('"LaunchDay"') IS NOT NULL AND to_regclass('"RequestQuota"') IS NOT NULL AND to_regclass('"Subscription"') IS NOT NULL AND to_regclass('"CommercialPlan"') IS NOT NULL AND to_regclass('"WalkIn"') IS NOT NULL AND to_regclass('"WalkInDesk"') IS NOT NULL AND to_regclass('"Activation"') IS NOT NULL AS ok`;
    ok = row.ok;
  } catch {}
  return Response.json(
    { ok },
    { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}

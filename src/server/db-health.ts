import { prisma } from "@/lib/prisma";

export async function checkDatabase(): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const check = prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SET LOCAL statement_timeout = '1000ms'`;
      const [row] = await tx.$queryRaw<{ ok: boolean }[]>`
        SELECT to_regclass('"PilotRun"') IS NOT NULL AND to_regclass('"Attribution"') IS NOT NULL
        AND to_regclass('"Prospect"') IS NOT NULL AND to_regclass('"AccountFactor"') IS NOT NULL
        AND to_regclass('"DeviceAccess"') IS NOT NULL AND to_regclass('"SupportCase"') IS NOT NULL
        AND to_regclass('"LaunchDay"') IS NOT NULL AND to_regclass('"RequestQuota"') IS NOT NULL
        AND to_regclass('"Subscription"') IS NOT NULL AND to_regclass('"CommercialPlan"') IS NOT NULL
        AND to_regclass('"WalkIn"') IS NOT NULL AND to_regclass('"WalkInDesk"') IS NOT NULL
        AND to_regclass('"Activation"') IS NOT NULL AS ok`;
      return !!row?.ok;
    }, { maxWait: 1000, timeout: 1500 });
    const deadline = new Promise<boolean>((resolve) => { timer = setTimeout(() => resolve(false), 1800); });
    return await Promise.race([check, deadline]);
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

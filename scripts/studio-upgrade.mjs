// Solo la instalación local, con PostgreSQL ya iniciado por local.mjs.
import { PrismaClient } from "@prisma/client";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const url = new URL(process.env.DATABASE_URL);
if (
  url.hostname !== "127.0.0.1" ||
  url.port !== "55449" ||
  url.searchParams.get("schema") !== "barberlocal"
)
  throw Error("Este paso solo admite la instalación local de Trimly.");
const db = new PrismaClient();
try {
  const [status] =
    await db.$queryRaw`SELECT to_regclass('"SiteEdition"') IS NOT NULL AS edition,
      to_regclass('"SiteAsset"') IS NOT NULL AS asset, to_regclass('"NoticeRead"') IS NOT NULL AS notices`;
  const count = Object.values(status).filter(Boolean).length;
  if (count === 0) {
    execFileSync(process.execPath, ["scripts/backup.mjs"], {
      stdio: "inherit",
      windowsHide: true,
    });
    const sql = readFileSync("prisma/studio.sql", "utf8");
    execFileSync(
      process.execPath,
      [
        "node_modules/prisma/build/index.js",
        "db",
        "execute",
        "--schema",
        "prisma/schema.prisma",
        "--stdin",
      ],
      {
        input: "BEGIN;\n" + sql + "\nCOMMIT;",
        stdio: ["pipe", "inherit", "inherit"],
        windowsHide: true,
      },
    );
  } else if (count !== 3)
    throw Error(
      "La instalación de Diseño web está incompleta. Revisa prisma/studio.sql antes de continuar.",
    );
  const [policy]=await db.$queryRaw`SELECT to_regclass('"BookingPolicy"') IS NOT NULL AS ok`;
  if(!policy.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/automation.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [goals]=await db.$queryRaw`SELECT to_regclass('"BarberGoal"') IS NOT NULL AS ok`;
  if (!goals.ok) {
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/barber-goals.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [club]=await db.$queryRaw`SELECT to_regclass('"CampaignContact"') IS NOT NULL AS ok`;
  if(!club.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/loyalty.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [credits]=await db.$queryRaw`SELECT to_regclass('"SubscriptionCredit"') IS NOT NULL AS ok`;
  if(!credits.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/subscriptions.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [lab]=await db.$queryRaw`SELECT to_regclass('"TestEvent"') IS NOT NULL AS ok`;
  if(!lab.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/payment-lab.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [growth]=await db.$queryRaw`SELECT to_regclass('"Activation"') IS NOT NULL AS ok`;
  if(!growth.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/growth.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [walk]=await db.$queryRaw`SELECT to_regclass('"WalkIn"') IS NOT NULL AS ok`;
  if(!walk.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/walk.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [checkout] = await db.$queryRaw`SELECT to_regclass('"RepeatBooking"') IS NOT NULL AS ok`;
  if (!checkout.ok) {
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/checkout.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [automation]=await db.$queryRaw`SELECT to_regclass('"ShopAutomation"') IS NOT NULL AS ok`;
  if(!automation.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/retention.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [membership]=await db.$queryRaw`SELECT to_regclass('"MemberPlan"') IS NOT NULL AS ok`;
  if(!membership.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/memberships.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [ops]=await db.$queryRaw`SELECT to_regclass('"Supply"') IS NOT NULL AS ok`;
  if(!ops.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/operations.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [launch]=await db.$queryRaw`SELECT to_regclass('"LaunchDay"') IS NOT NULL AS ok`;
  if(!launch.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/launch.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [pilot]=await db.$queryRaw`SELECT to_regclass('"DeviceAccess"') IS NOT NULL AS ok`;
  if(!pilot.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/pilot.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [sales]=await db.$queryRaw`SELECT to_regclass('"Attribution"') IS NOT NULL AS ok`;
  if(!sales.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/sales.sql"],{stdio:"inherit",windowsHide:true});
  }
  const [trimly]=await db.$queryRaw`SELECT to_regclass('"PilotRun"') IS NOT NULL AS ok`;
  if(!trimly.ok){
    execFileSync(process.execPath,["scripts/backup.mjs"],{stdio:"inherit",windowsHide:true});
    execFileSync(process.execPath,["node_modules/prisma/build/index.js","db","execute","--schema","prisma/schema.prisma","--file","prisma/trimly.sql"],{stdio:"inherit",windowsHide:true});
  }
} finally {
  await db.$disconnect();
}

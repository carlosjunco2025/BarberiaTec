import { PrismaClient, Prisma } from "@prisma/client";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { gzipSync, gunzipSync } from "node:zlib";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const tables = [
  "barbershop",
  "user",
  "barber",
  "customer",
  "service",
  "product",
  "workSchedule",
  "timeBlock",
  "appointment",
  "cashEntry",
  "cashClosing",
  "review",
  "loyaltyCard",
  "waitlistEntry",
  "commercialPlan",
  "subscription",
  "billingOrder",
  "platformEvent",
  "siteEdition",
  "siteAsset",
  "noticeRead",
  "bookingPolicy",
  "barberGoal",
  "rewardsPolicy","promotion","loyaltyEntry","marketingPermission","campaignContact","subscriptionCredit","testPolicy","testPayment","testEvent","activation","walkInDesk","walkIn","shopAutomation","appointmentDeposit","recoveryJob","memberPlan","memberPass","passPayment","passUsage","cutRecord","photoPermission","cutPhoto","leaveRequest","supply","supplyDose","supplyMove","supportCase","launchDay","prospect","accountFactor","deviceAccess","founder","reward","campaign","quote","voucher","outreach","story","attribution","pilotRun",
];
const header = Buffer.from("BT01");
const key = Buffer.from(process.env.BACKUP_KEY || "", "base64");
const restoring = process.argv[2] === "--restore";
const destination = process.env.RESTORE_DATABASE_URL;
const dir = resolve(process.env.BACKUP_DIR || "backups");
function open(data) {
  if (!data.subarray(0, 4).equals(header)) throw Error("format");
  const stream = createDecipheriv("aes-256-gcm", key, data.subarray(4, 16));
  stream.setAAD(header);
  stream.setAuthTag(data.subarray(16, 32));
  return JSON.parse(
    gunzipSync(
      Buffer.concat([stream.update(data.subarray(32)), stream.final()]),
    ).toString("utf8"),
  );
}
async function backup() {
  const db = new PrismaClient();
  try {
    const [info] =
      await db.$queryRaw`SELECT to_regclass('"Subscription"') IS NOT NULL AS ok`;
    const [studio] = await db.$queryRaw`SELECT to_regclass('"SiteEdition"') IS NOT NULL AS ok`;
    const [policy] = await db.$queryRaw`SELECT to_regclass('"BookingPolicy"') IS NOT NULL AS ok`;
    const [goals] = await db.$queryRaw`SELECT to_regclass('"BarberGoal"') IS NOT NULL AS ok`;
    const [club] = await db.$queryRaw`SELECT to_regclass('"CampaignContact"') IS NOT NULL AS ok`;
    const [credit] = await db.$queryRaw`SELECT to_regclass('"SubscriptionCredit"') IS NOT NULL AS ok`;
    const [lab] = await db.$queryRaw`SELECT to_regclass('"TestEvent"') IS NOT NULL AS ok`;
    const [growth] = await db.$queryRaw`SELECT to_regclass('"Activation"') IS NOT NULL AS ok`;
    const [walk] = await db.$queryRaw`SELECT to_regclass('"WalkIn"') IS NOT NULL AS ok`;
    const [automation]=await db.$queryRaw`SELECT to_regclass('"ShopAutomation"') IS NOT NULL AS ok`;
    const [membership]=await db.$queryRaw`SELECT to_regclass('"MemberPlan"') IS NOT NULL AS ok`;
    const [ops]=await db.$queryRaw`SELECT to_regclass('"Supply"') IS NOT NULL AS ok`;
    const [launch]=await db.$queryRaw`SELECT to_regclass('"LaunchDay"') IS NOT NULL AS ok`;
    const [pilot]=await db.$queryRaw`SELECT to_regclass('"DeviceAccess"') IS NOT NULL AS ok`;
    const [sales]=await db.$queryRaw`SELECT to_regclass('"Attribution"') IS NOT NULL AS ok`;
    const [trimly]=await db.$queryRaw`SELECT to_regclass('"PilotRun"') IS NOT NULL AS ok`;
    const included = tables.slice(0, !info.ok ? 14 : !studio.ok ? 18 : !policy.ok ? 21 : !goals.ok ? 22 : !club.ok ? 23 : !credit.ok ? 28 : !lab.ok ? 29 : !growth.ok ? 32 : !walk.ok ? 33 : !automation.ok ? 35 : !membership.ok ? 38 : !ops.ok ? tables.indexOf("supply") : !launch.ok ? tables.indexOf("supportCase") : !pilot.ok ? tables.indexOf("prospect") : !sales.ok ? tables.indexOf("founder") : !trimly.ok ? tables.indexOf("pilotRun") : tables.length);
    const rows = await db.$transaction(
      // Antes de migrar, el cliente regenerado ya conoce autoCents pero la tabla aún no.
      included.map((t) => t === "appointment" ? db.$queryRaw`SELECT * FROM "Appointment"`
        : t === "walkInDesk" ? db.$queryRaw`SELECT * FROM "WalkInDesk"`
        : t === "walkIn" ? db.$queryRaw`SELECT * FROM "WalkIn"`
        : t === "barber" ? db.$queryRaw`SELECT * FROM "Barber"`
        : t === "subscription" && !credit.ok
        ? db.$queryRaw`SELECT * FROM "Subscription"`
        : db[t].findMany()),
      { isolationLevel: "RepeatableRead" },
    );
    const stamp = new Date().toISOString().replaceAll(":", "-");
    const iv = randomBytes(12);
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(header);
    const encrypted = Buffer.concat([
      cipher.update(
        gzipSync(JSON.stringify({ tables: included, rows, stamp })),
      ),
      cipher.final(),
    ]);
    const bytes = Buffer.concat([header, iv, cipher.getAuthTag(), encrypted]);
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const file = join(dir, stamp + ".btbackup");
    await writeFile(file, bytes, { flag: "wx", mode: 0o600 });
    const check = open(await readFile(file));
    if (check.stamp !== stamp) throw Error("verify");
    console.log(
      "Respaldo verificado",
      stamp,
      rows.map((r) => r.length).join(","),
    );
  } finally {
    await db.$disconnect();
  }
}
async function restore() {
  if (
    !destination ||
    destination === process.env.DATABASE_URL ||
    !process.argv[3]
  )
    throw Error("destination");
  const data = open(await readFile(process.argv[3]));
  if (
    [14, 18, 21, 22, 23, 28, 29, 32, 33, 35, 38, tables.indexOf("supply"), tables.indexOf("supportCase"), tables.indexOf("prospect"), tables.indexOf("founder"), tables.indexOf("pilotRun")].includes(data.tables.length) &&
    JSON.stringify(data.tables) === JSON.stringify(tables.slice(0, data.tables.length))
  ) {
    data.tables = tables;
    while (data.rows.length < tables.length) data.rows.push([]);
  }
  if (JSON.stringify(data.tables) !== JSON.stringify(tables))
    throw Error("schema");
  const db = new PrismaClient({ datasourceUrl: destination });
  try {
    await db.$transaction(
      async (tx) => {
        for (const t of tables)
          if (await tx[t].count()) throw Error("nonempty");
        for (const [i, t] of tables.entries()) {
          const items = data.rows[i];
            if(t==="deviceAccess")for(const item of items)item.revoked=true;
          if (t==="cutPhoto")for(const item of items)item.content=Buffer.from(item.content.data??item.content);
          if(t==="barber"||t==="appointment"){
              const column=t==="barber"?"serviceRates":"ticket";
              for(const item of items)if(item[column]===null)item[column]=Prisma.DbNull;
            }
            if (t === "cashClosing")
            for (const item of items)
              if (item.byMethod === null) item.byMethod = Prisma.DbNull;
          if (items.length) await tx[t].createMany({ data: items });
          if ((await tx[t].count()) !== items.length) throw Error("count");
        }
      },
      { timeout: 120000, isolationLevel: "Serializable" },
    );
    await mkdir(dir,{recursive:true});
    await writeFile(join(dir,"restore-verified.json"),JSON.stringify({at:new Date().toISOString(),stamp:data.stamp}),{mode:0o600});
    console.log(
      "Restauración verificada",
      data.rows.map((r) => r.length).join(","),
    );
  } finally {
    await db.$disconnect();
  }
}
if (key.length !== 32) {
  console.error("Configura BACKUP_KEY en Base64 (32 bytes).");
  process.exitCode = 1;
} else if (restoring) {
  try {
    await restore();
  } catch {
    console.error(
      "Sin restauración. Revisa archivo, clave y RESTORE_DATABASE_URL. El esquema destino debe estar creado y vacío.",
    );
    process.exitCode = 1;
  }
} else {
  const daily = process.argv[2] === "--daily";
  do {
    try {
      await backup();
    } catch {
      console.error(
        "No se verificó el respaldo. Revisa acceso, espacio y base de datos.",
      );
      if (!daily) process.exitCode = 1;
    }
    if (daily) await sleep(86400000);
  } while (daily);
}

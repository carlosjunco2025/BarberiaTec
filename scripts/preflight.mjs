import { PrismaClient } from "@prisma/client";
import { readFileSync, existsSync } from "node:fs";
import bcrypt from "bcryptjs";
const env = process.env;
const issues = [];
if (env.BT_PERU_SANDBOX === "on" || env.TAYPI_SECRET_KEY || env.CULQI_SECRET_KEY)
  issues.push("Retira las credenciales del laboratorio y desactiva BT_PERU_SANDBOX.");
if(env.AUTH_SECRET && env.AUTH_SECRET!==env.NEXTAUTH_SECRET)
  issues.push("Unifica AUTH_SECRET y NEXTAUTH_SECRET.");
if(Intl.DateTimeFormat().resolvedOptions().timeZone!=="America/Lima")
  issues.push("Configura TZ=America/Lima para los horarios públicos.");
if (env.BT_MAIL_MODE === "preview" || env.MP_MODE === "sandbox")
  issues.push("Desactiva los simuladores en producción.");
const example = existsSync(".env.example")
  ? readFileSync(".env.example", "utf8")
  : "";
const secret = env.NEXTAUTH_SECRET;
if (!secret || secret.length < 32 || example.includes(secret))
  issues.push("Cambia NEXTAUTH_SECRET por un secreto propio.");
if (
  !env.NEXTAUTH_URL?.startsWith("https://") ||
  env.AUTH_URL !== env.NEXTAUTH_URL ||
  env.NEXT_PUBLIC_APP_URL !== env.NEXTAUTH_URL
)
  issues.push("Usa el mismo origen HTTPS en AUTH_URL, NEXTAUTH_URL y NEXT_PUBLIC_APP_URL.");
if (!env.DATABASE_URL || example.includes(env.DATABASE_URL))
  issues.push("Revisa la conexión de producción.");
if (
  Buffer.from(env.BACKUP_KEY || "", "base64").length !== 32 ||
  env.BACKUP_KEY === secret
)
  issues.push("Configura una clave de respaldo independiente.");
if (!env.BACKUP_DIR)
  issues.push("Configura un directorio privado de respaldos.");
for (const field of [
  "BT_COMPANY",
  "BT_RUC",
  "BT_ADDRESS",
  "BT_CONTACT",
  "BT_RETENTION",
  "BT_CLAIMS_URL",
]) {
  if (!env[field]?.trim()) issues.push("Falta " + field);
}
if (
  !/^\d{11}$/.test(env.BT_RUC || "") ||
  !env.BT_CLAIMS_URL?.startsWith("https://") ||
  !env.BT_CONTACT?.includes("@") ||
  env.BT_LEGAL_APPROVED !== "v1"
)
  issues.push("Confirma datos del operador y revisión de condiciones v1.");
if (!/^[A-Z2-7]{32,}$/.test(env.CENTRAL_TOTP_SECRET || ""))
  issues.push("Configura el segundo factor central.");
if (
  env.SAAS_SIGNUP !== "off" &&
  (env.BT_MAIL_MODE !== "smtp" ||
    !env.SMTP_HOST ||
    !env.SMTP_USER ||
    !env.SMTP_PASSWORD ||
    !env.SMTP_FROM)
)
  issues.push("Configura SMTP o cierra las altas públicas.");
if (env.MP_MODE === "sandbox")
  issues.push("No uses pagos de prueba con la base comercial.");
if (
  env.MP_MODE === "live" &&
  (!env.MP_ACCESS_TOKEN ||
    !env.MP_WEBHOOK_SECRET ||
    !env.MP_COLLECTOR_ID ||
    env.MP_ENABLE_LIVE !== "yes")
)
  issues.push("Completa la configuración del proveedor o desactívalo.");
if (env.PLATFORM_PASSWORD)
  issues.push("Retira la contraseña temporal de inicialización.");
const db = new PrismaClient();
try {
  if (
    !(await db.user.count({
      where: { role: "SUPER_ADMIN", barbershopId: null },
    }))
  )
    issues.push("Inicializa la administración central.");
  if (!(await db.commercialPlan.count({ where: { active: true } })))
    issues.push("Publica al menos un plan.");
  if (!env.SAAS_PAYMENT_INSTRUCTIONS)
    issues.push("Configura SAAS_PAYMENT_INSTRUCTIONS.");
  const [sales] = await db.$queryRaw`SELECT bool_and(to_regclass(quote_ident(t)) IS NOT NULL) AS ok FROM unnest(ARRAY['Founder','Reward','Campaign','Quote','Voucher','PilotRun','Outreach','Story','Attribution']) AS names(t)`;
  if(!sales.ok)issues.push("Falta actualizar las tablas comerciales de Trimly.");
  const budget=Number(process.env.BT_DB_BUDGET_MB || 500);
  if(!Number.isFinite(budget)||budget<=0)issues.push("Revisa BT_DB_BUDGET_MB.");
  const [pilot]=await db.$queryRaw`SELECT to_regclass('"Activation"') IS NOT NULL AND to_regclass('"WalkInDesk"') IS NOT NULL AND to_regclass('"WalkIn"') IS NOT NULL AS ok`;
  if(!pilot.ok)issues.push("Falta actualizar las tablas de activación y cola.");
  const [guard] =
    await db.$queryRaw`SELECT to_regclass('"RequestQuota"') IS NOT NULL AS ok`;
  if (!guard.ok) issues.push("Ejecuta npm run saas:guard");
  const demo = readFileSync("prisma/seed.ts", "utf8").match(
    /bcrypt.hash\("([^"]+)"/,
  )?.[1];
  const users = await db.user.findMany({
    select: { role: true, passwordHash: true },
  });

  if (demo)
    for (const u of users)
      if (await bcrypt.compare(demo, u.passwordHash)) {
        issues.push("Quedan cuentas con contraseña de demostración.");
        break;
      }
} catch {
  issues.push("No se pudo verificar la base de datos.");
} finally {
  await db.$disconnect();
}
if (issues.length) {
  console.error(issues.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    "Controles básicos correctos. Verifica dominio, copias y zona horaria antes de activar el servicio.",
  );

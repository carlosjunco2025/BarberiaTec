import { PrismaClient } from "@prisma/client";
import { readFileSync, existsSync } from "node:fs";
import bcrypt from "bcryptjs";
const env = process.env;
const issues = [];
const example = existsSync(".env.example")
  ? readFileSync(".env.example", "utf8")
  : "";
const secret = env.NEXTAUTH_SECRET;
if (!secret || secret.length < 32 || example.includes(secret))
  issues.push("Cambia NEXTAUTH_SECRET por un secreto propio.");
if (
  !env.NEXTAUTH_URL?.startsWith("https://") ||
  env.NEXT_PUBLIC_APP_URL !== env.NEXTAUTH_URL
)
  issues.push("Configura un origen HTTPS coincidente.");
if (!env.DATABASE_URL || example.includes(env.DATABASE_URL))
  issues.push("Revisa la conexión de producción.");
if (
  Buffer.from(env.BACKUP_KEY || "", "base64").length !== 32 ||
  env.BACKUP_KEY === secret
)
  issues.push("Configura una clave de respaldo independiente.");
if (!env.BACKUP_DIR)
  issues.push("Configura un directorio privado de respaldos.");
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
  const demo = readFileSync("prisma/seed.ts", "utf8").match(
    /bcrypt.hash\("([^"]+)"/,
  )?.[1];
  const users = await db.user.findMany({
    select: { role: true, passwordHash: true },
  });
  if (!users.some((u) => u.role === "OWNER"))
    issues.push("Falta una cuenta de propietario.");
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

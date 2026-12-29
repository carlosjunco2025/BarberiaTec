import {validPassword} from "../src/lib/password-policy.mjs";
import { prisma } from "../src/lib/prisma";
import { ready, event, renewals } from "../src/server/saas";
import { readFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import bcrypt from "bcryptjs";
import { z } from "zod";
async function main() {
  await prisma.$executeRaw`CREATE TABLE IF NOT EXISTS "RequestQuota" ("key" TEXT PRIMARY KEY,"bucket" BIGINT NOT NULL,"hits" INTEGER NOT NULL,"expires" TIMESTAMPTZ NOT NULL)`;
  if (["guard", "init"].includes(process.argv[2])) {
    // master had four categories. Also repair previously upgraded databases.
    await prisma.$executeRaw`ALTER TYPE "ServiceCategory" ADD VALUE IF NOT EXISTS 'COLOR'`;
    await prisma.$executeRaw`ALTER TYPE "ServiceCategory" ADD VALUE IF NOT EXISTS 'NINOS'`;
  }
  if (process.argv[2] === "guard") return;
  if (process.argv[2] === "renew") {
    do {
      try {
        console.log("Órdenes creadas", await renewals());
      } catch (e) {
        if (!process.argv.includes("--daily")) throw e;
        console.error("Error de renovación. Se reintentará en 15 minutos.");
      }
      if (!process.argv.includes("--daily")) break;
      await wait(900000);
    } while (true);
    return;
  }
  const email = z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .parse(process.env.PLATFORM_EMAIL);
  const password = z
    .string()
    .min(16)
    .refine((s) => validPassword(s,16),"Usa 16 caracteres, una mayúscula y un número. Máximo 72 bytes.")
    .parse(process.env.PLATFORM_PASSWORD);
  const passwordHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(724631)`;
      if (!(await ready(tx))) {
        const sql = readFileSync("prisma/saas.sql", "utf8");
        for (const statement of sql.split(";"))
          if (statement.trim()) await tx.$executeRawUnsafe(statement);
      }
      const account = await tx.user.findUnique({ where: { email } });
      if (account && (account.role !== "SUPER_ADMIN" || account.barbershopId))
        throw Error("email");
      if (!account) {
        if (
          await tx.user.count({
            where: { role: "SUPER_ADMIN", barbershopId: null },
          })
        )
          throw Error("admin");
        await tx.user.create({
          data: {
            name: "Administración central",
            email,
            passwordHash,
            role: "SUPER_ADMIN",
          },
        });
        await event(tx, email, "Creación de la administración central");
      }
      if (!(await tx.commercialPlan.count()))
        await tx.commercialPlan.createMany({
          data: [
            { name: "Inicio", cents: 4900, seats: 2 },
            { name: "Equipo", cents: 7900, seats: 6 },
            { name: "Estudio", cents: 9900, seats: 20 },
          ],
        });
    },
    { timeout: 30000 },
  );
  console.log(
    "Plataforma preparada. No se modificaron las cuentas ni las suscripciones existentes.",
  );
}
main()
  .catch((e) => {
    console.error(
      "No se completó la operación. Comprueba la base, el esquema, PLATFORM_EMAIL y PLATFORM_PASSWORD. Código:",
      e.code ?? e.name,
    );
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

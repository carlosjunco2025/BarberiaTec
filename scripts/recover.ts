import { PrismaClient } from "@prisma/client";
import { encode } from "next-auth/jwt";
import { version } from "../src/server/access";
const db = new PrismaClient();
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || !process.env.NEXTAUTH_SECRET)
    throw Error("Indica el correo y configura NEXTAUTH_SECRET.");
  const u = await db.user.findUniqueOrThrow({ where: { email } });
  console.log(
    await encode({
      token: { sub: u.id, version: version(u.passwordHash) },
      secret: process.env.NEXTAUTH_SECRET,
      salt: "barber-recovery-v1",
      maxAge: 900,
    }),
  );
}
main()
  .catch(() => {
    console.error("Comprueba cuenta, conexión y configuración.");
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());

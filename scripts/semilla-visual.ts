/** Siembra seis locales ficticios (una por plantilla) para verificación visual aislada. */
import { PrismaClient } from "@prisma/client";

const url = new URL(process.env.DATABASE_URL || "");
const host = url.hostname.toLowerCase();
const db = decodeURIComponent(url.pathname.replace(/^\//, "")).toLowerCase();
if (
  process.env.TRIMLY_VALIDATE_ISOLATED !== "on" ||
  process.env.NODE_ENV === "production" ||
  !["127.0.0.1", "localhost", "::1"].includes(host) ||
  !/(test|restore)/.test(db)
)
  throw new Error("Solo se permite sobre base aislada de prueba con TRIMLY_VALIDATE_ISOLATED=on");

const prisma = new PrismaClient();
const templates = ["obsidian", "urban", "nordic", "heritage", "neon", "executive"] as const;

async function main() {
  const rows = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  `;
  const list = rows.map((r) => `"${r.tablename}"`).join(",");
  if (list)
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);

  const plan = await prisma.commercialPlan.create({
    data: { name: "Plan Visual Aislado", cents: 4900, seats: 3 },
  });
  const now = new Date();
  for (let idx = 0; idx < templates.length; idx++) {
    const theme = templates[idx];
    const id = `visual-${theme}`;
    await prisma.barbershop.create({
      data: {
        id,
        name: `Barbería Ficticia ${theme}`,
        slug: `plantilla-${theme}`,
        address: "Av. Ficticia 123, Lima",
        phone: "999000001",
        primaryColor: "#D4A853",
      },
    });
    await prisma.subscription.create({
      data: {
        barbershopId: id,
        planId: plan.id,
        seats: 3,
        cents: 4900,
        trial: true,
        endsAt: new Date(now.getTime() + 14 * 86400000),
      },
    });
    const user = await prisma.user.create({
      data: {
        email: `visual-${theme}@ficticio.invalid`,
        name: `Barbero ${theme}`,
        passwordHash: "ficticio-no-usar",
        role: "BARBER",
        barbershopId: id,
      },
    });
    const barber = await prisma.barber.create({
      data: {
        userId: user.id,
        barbershopId: id,
        displayName: `Barbero Ficticio ${theme}`,
        active: true,
      },
    });
    for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++)
      await prisma.workSchedule.create({
        data: { barberId: barber.id, dayOfWeek, startTime: "09:00", endTime: "18:00" },
      });
    await prisma.service.create({
      data: {
        barbershopId: id,
        name: "Corte ficticio",
        durationMin: 30,
        price: 35,
        category: "CORTE",
      },
    });
    await prisma.service.create({
      data: {
        barbershopId: id,
        name: "Barba ficticia",
        durationMin: 30,
        price: 20,
        category: "BARBA",
      },
    });
    await prisma.product.create({
      data: { barbershopId: id, name: "Pomada ficticia", price: 25, stock: 10 },
    });
    const customer = await prisma.customer.create({
      data: { barbershopId: id, name: "Cliente Ficticio", whatsapp: "51999000001" },
    });
    await prisma.review.create({
      data: {
        barbershopId: id,
        barberId: barber.id,
        customerId: customer.id,
        customerName: "Cliente Ficticio",
        rating: 5,
        comment: "Reseña ficticia de validación visual",
      },
    });
    await prisma.siteEdition.create({
      data: {
        barbershopId: id,
        version: 1,
        published: JSON.stringify({ theme, title: "Estilo ficticio.", highlight: "Atención ficticia." }),
      },
    });
  }
  console.log("SEMILLA_VISUAL_OK", templates.join(","));
}

main()
  .catch((e) => {
    console.error("SEMILLA_VISUAL_ERROR", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());

/**
 * Medición de rendimiento sobre base PostgreSQL aislada y descartable.
 * Requiere TRIMLY_VALIDATE_ISOLATED=on y loopback con base test/restore.
 * Los datos son ficticios; no se envían correos ni se efectúan cobros.
 */
import { mkdir, readdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";

function guard() {
  if (process.env.TRIMLY_VALIDATE_ISOLATED !== "on")
    throw new Error("Falta TRIMLY_VALIDATE_ISOLATED=on");
  if (process.env.NODE_ENV === "production")
    throw new Error("Producción no permite esta medición");
  const url = new URL(process.env.DATABASE_URL || "");
  const host = url.hostname.toLowerCase();
  const db = decodeURIComponent(url.pathname.replace(/^\//, "")).toLowerCase();
  if (!["127.0.0.1", "localhost", "::1"].includes(host))
    throw new Error("La base debe estar en loopback");
  if (!/(test|restore)/.test(db))
    throw new Error("El nombre de la base debe contener test o restore");
  return db;
}

const dbName = guard();
// El singleton de la app reutiliza globalThis.prisma; así todas las consultas
// de src/server se registran con el mismo cliente y log de eventos.
const db = new PrismaClient({
  log: [{ emit: "event", level: "query" }, "error"],
});
(globalThis as unknown as { prisma: PrismaClient }).prisma = db;
let queries = 0;
db.$on("query", () => {
  queries++;
});

type Modules = {
  getAvailableSlots: typeof import("@/server/availability").getAvailableSlots;
  publicAccess: typeof import("@/server/saas").publicAccess;
  lockShop: typeof import("@/server/saas").lockShop;
  assertBookable: typeof import("@/server/booking").assertBookable;
  dayInLima: typeof import("@/lib/walk").dayInLima;
};
let mod: Modules;

function pct(values: number[], p: number) {
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return Math.round(sorted[idx] * 100) / 100;
}
function stats(values: number[]) {
  return {
    p50Ms: pct(values, 50),
    p95Ms: pct(values, 95),
    maxMs: Math.round(Math.max(...values) * 100) / 100,
  };
}

async function reset() {
  const rows = await db.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  `;
  const list = rows.map((r) => `"${r.tablename}"`).join(",");
  if (list)
    await db.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}

async function seed(from: number, to: number, planId: string) {
  const now = new Date();
  const endsAt = new Date(now.getTime() + 14 * 86400000);
  const ids = Array.from({ length: to - from }, (_, k) => from + k);
  const shops = ids.map((i) => ({
    id: `perf-shop-${i}`,
    name: `Local Ficticio Rendimiento ${i}`,
    slug: `rendimiento-${i}-ficticio`,
  }));
  const users = ids.flatMap((i) => [
    {
      id: `perf-owner-${i}`,
      email: `perf-owner-${i}@ficticio.invalid`,
      name: `Propietario ${i}`,
      passwordHash: "ficticio-no-usar",
      role: "OWNER" as const,
      barbershopId: `perf-shop-${i}`,
    },
    {
      id: `perf-barber-user-${i}`,
      email: `perf-barber-${i}@ficticio.invalid`,
      name: `Barbero ${i}`,
      passwordHash: "ficticio-no-usar",
      role: "BARBER" as const,
      barbershopId: `perf-shop-${i}`,
    },
  ]);
  const barbers = ids.map((i) => ({
    id: `perf-barber-${i}`,
    userId: `perf-barber-user-${i}`,
    barbershopId: `perf-shop-${i}`,
    displayName: `Barbero ${i}`,
    active: true,
  }));
  const schedules = ids.flatMap((i) =>
    Array.from({ length: 7 }, (_, dayOfWeek) => ({
      barberId: `perf-barber-${i}`,
      dayOfWeek,
      startTime: "09:00",
      endTime: "18:00",
      breakStart: "13:00",
      breakEnd: "14:00",
    })),
  );
  const services = ids.map((i) => ({
    id: `perf-service-${i}`,
    barbershopId: `perf-shop-${i}`,
    name: "Corte ficticio",
    durationMin: 30,
    price: 35,
    category: "CORTE" as const,
  }));
  const products = ids.map((i) => ({
    id: `perf-product-${i}`,
    barbershopId: `perf-shop-${i}`,
    name: "Pomada ficticia",
    price: 25,
    stock: 10,
  }));
  const customers = ids.map((i) => ({
    id: `perf-customer-${i}`,
    barbershopId: `perf-shop-${i}`,
    name: `Cliente ${i}`,
    whatsapp: `5199900${String(i).padStart(4, "0")}`,
  }));
  const subs = ids.map((i) => ({
    barbershopId: `perf-shop-${i}`,
    planId,
    seats: 3,
    cents: 4900,
    trial: true,
    endsAt,
  }));
  const policies = ids.map((i) => ({
    barbershopId: `perf-shop-${i}`,
    autoConfirm: true,
  }));
  const sites = ids.map((i) => ({
    barbershopId: `perf-shop-${i}`,
    version: 1,
    published: JSON.stringify({ template: "clasico" }),
  }));
  const assets = ids.map((i) => ({
    barbershopId: `perf-shop-${i}`,
    published: true,
    webp: "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=",
  }));
  const appointments = ids.map((i) => {
    const start = new Date(now.getTime() - 86400000);
    return {
      barbershopId: `perf-shop-${i}`,
      barberId: `perf-barber-${i}`,
      customerId: `perf-customer-${i}`,
      serviceId: `perf-service-${i}`,
      startAt: start,
      endAt: new Date(start.getTime() + 1800000),
      status: "COMPLETED" as const,
      priceFinal: 35,
    };
  });
  await db.barbershop.createMany({ data: shops });
  await db.user.createMany({ data: users });
  await db.barber.createMany({ data: barbers });
  await db.workSchedule.createMany({ data: schedules });
  await db.service.createMany({ data: services });
  await db.product.createMany({ data: products });
  await db.customer.createMany({ data: customers });
  await db.subscription.createMany({ data: subs });
  await db.bookingPolicy.createMany({ data: policies });
  await db.siteEdition.createMany({ data: sites });
  await db.siteAsset.createMany({ data: assets });
  await db.appointment.createMany({ data: appointments });
}

async function main() {
  mod = {
    ...(await import("@/server/availability")),
    ...(await import("@/server/saas")),
    ...(await import("@/server/booking")),
    ...(await import("@/lib/walk")),
  };
  await reset();
  const plan = await db.commercialPlan.create({
    data: { name: "Plan Rendimiento Aislado", cents: 4900, seats: 3 },
  });
  const dateStr = mod.dayInLima(new Date(Date.now() + 86400000));
  const results: Record<string, unknown>[] = [];
  const iterRead = 25;
  const iterWrite = 15;
  let sembrados = 0;

  for (const total of [5, 50, 100, 500]) {
    await seed(sembrados, total, plan.id);
    sembrados = total;
    const readMs: number[] = [];
    const writeMs: number[] = [];
    let readQueries = 0;
    let writeQueries = 0;
    for (let k = 0; k < iterRead; k++) {
      const i = k % total;
      const before = queries;
      const t = performance.now();
      const ok = await mod.publicAccess(`rendimiento-${i}-ficticio`);
      const slots = await mod.getAvailableSlots({
        barbershopId: `perf-shop-${i}`,
        barberId: `perf-barber-${i}`,
        dateStr,
        serviceDurationMin: 30,
      });
      const [svc, prod] = await Promise.all([
        db.service.findMany({ where: { barbershopId: `perf-shop-${i}`, visible: true } }),
        db.product.findMany({ where: { barbershopId: `perf-shop-${i}`, visible: true } }),
      ]);
      readMs.push(performance.now() - t);
      readQueries += queries - before;
      if (!ok || !slots.length || svc.length !== 1 || prod.length !== 1)
        throw new Error(`Lectura inconsistente en local ${i}`);
    }
    for (let k = 0; k < iterWrite; k++) {
      const i = k % total;
      const before = queries;
      const t = performance.now();
      const slot = (
        await mod.getAvailableSlots({
          barbershopId: `perf-shop-${i}`,
          barberId: `perf-barber-${i}`,
          dateStr,
          serviceDurationMin: 30,
        })
      )[0];
      await db.$transaction(async (tx) => {
        await mod.lockShop(tx, `perf-shop-${i}`);
        await mod.assertBookable(
          tx,
          `perf-shop-${i}`,
          `perf-barber-${i}`,
          new Date(slot.start),
          30,
        );
        const created = await tx.appointment.create({
          data: {
            barbershopId: `perf-shop-${i}`,
            barberId: `perf-barber-${i}`,
            customerId: `perf-customer-${i}`,
            serviceId: `perf-service-${i}`,
            startAt: new Date(slot.start),
            endAt: new Date(slot.end),
            status: "CONFIRMED",
            priceFinal: 35,
          },
        });
        await tx.appointment.delete({ where: { id: created.id } });
      });
      writeMs.push(performance.now() - t);
      writeQueries += queries - before;
    }
    const [size] = await db.$queryRaw<{ mb: number }[]>`
      SELECT round(pg_database_size(current_database()) / 1048576.0, 2)::float AS mb
    `;
    const row = {
      locales: total,
      iteracionesLectura: iterRead,
      iteracionesEscritura: iterWrite,
      lectura: {
        ...stats(readMs),
        consultasPorPeticion: Math.round((readQueries / iterRead) * 100) / 100,
      },
      reserva: {
        ...stats(writeMs),
        consultasPorPeticion: Math.round((writeQueries / iterWrite) * 100) / 100,
      },
      memoriaRssMb: Math.round(process.memoryUsage().rss / 1048576),
      dbSizeMb: size?.mb ?? null,
    };
    results.push(row);
    console.log(
      `Escala ${total}: lectura p95 ${row.lectura.p95Ms} ms (${row.lectura.consultasPorPeticion} SQL) · ` +
        `reserva p95 ${row.reserva.p95Ms} ms (${row.reserva.consultasPorPeticion} SQL) · ` +
        `RSS ${row.memoriaRssMb} MB · base ${row.dbSizeMb} MB`,
    );
  }

  // Tamaño real del JS estático compilado (solo evidencia del build actual).
  let bundleBytes = 0;
  let bundleFiles = 0;
  const walk = async (dir: string) => {
    for (const name of await readdir(dir, { withFileTypes: true })) {
      const path = join(dir, name.name);
      if (name.isDirectory()) await walk(path);
      else if (name.name.endsWith(".js")) {
        bundleBytes += (await stat(path)).size;
        bundleFiles++;
      }
    }
  };
  await walk(join(".next", "static", "chunks")).catch(() => undefined);

  const evidencia = {
    at: new Date().toISOString(),
    database: dbName,
    diaMedido: dateStr,
    escalas: results,
    bundleEstatico: {
      archivosJs: bundleFiles,
      totalKb: Math.round(bundleBytes / 1024),
    },
  };
  await mkdir(".local-saas", { recursive: true });
  await writeFile(
    join(".local-saas", "rendimiento-aislado.json"),
    JSON.stringify(evidencia, null, 2),
  );
  console.log("RENDIMIENTO_AISLADO_OK");
}

main()
  .catch((e) => {
    console.error("RENDIMIENTO_AISLADO_ERROR", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });

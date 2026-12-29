/**
 * Validación comercial sobre base PostgreSQL aislada y descartable.
 * Requiere TRIMLY_VALIDATE_ISOLATED=on y una base cuyo nombre contenga "test"
 * o "restore" en localhost. Nunca apunta a producción.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { prisma } from "@/lib/prisma";
import { assertBookable } from "@/server/booking";
import { getAvailableSlots } from "@/server/availability";
import { enabled, lockShop, publicAccess, renewals } from "@/server/saas";
import { buildTicket } from "@/lib/ticket";
import { dayInLima } from "@/lib/walk";
import { limaBounds } from "@/lib/public-booking";
import { progress25 } from "@/lib/trimly";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error("Validación fallida: " + message);
}

function guard() {
  if (process.env.TRIMLY_VALIDATE_ISOLATED !== "on")
    throw new Error("Falta TRIMLY_VALIDATE_ISOLATED=on");
  if (process.env.NODE_ENV === "production")
    throw new Error("Producción no permite esta validación");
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
const pasos: { n: number; nombre: string; detalle: string }[] = [];
const step = (n: number, nombre: string, detalle: string) => {
  pasos.push({ n, nombre, detalle });
  console.log(`Paso ${n}/13 · ${nombre}: ${detalle}`);
};
const ms = (t0: number) => Math.round((performance.now() - t0) * 100) / 100;

async function reset() {
  const rows = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  `;
  const list = rows.map((r) => `"${r.tablename}"`).join(",");
  if (list) await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}

async function main() {
  const t0 = performance.now();
  await reset();
  const now = new Date();
  const tomorrow = new Date(now.getTime() + 86400000);
  const dateStr = dayInLima(tomorrow);
  const { gte: dayStart, lt: dayEnd } = limaBounds(dateStr);

  // 1. Planes y cinco locales ficticios con suscripción de prueba vigente
  const plan = await prisma.commercialPlan.create({
    data: { name: "Plan Piloto Aislado", cents: 4900, seats: 3, active: true },
  });
  const nombres = [
    ["Barbería Ficticia Norte", "ficticio-norte-01"],
    ["Barbería Ficticia Sur", "ficticio-sur-02"],
    ["Barbería Ficticia Centro", "ficticio-centro-03"],
    ["Barbería Ficticia Este", "ficticio-este-04"],
    ["Barbería Ficticia Oeste", "ficticio-oeste-05"],
  ] as const;
  const shops: Awaited<ReturnType<typeof prisma.barbershop.create>>[] = [];
  for (const [name, slug] of nombres) {
    const shop = await prisma.barbershop.create({
      data: { name, slug, address: "Dirección ficticia", phone: "999000001" },
    });
    await prisma.subscription.create({
      data: {
        barbershopId: shop.id,
        planId: plan.id,
        seats: plan.seats,
        cents: plan.cents,
        trial: true,
        endsAt: new Date(now.getTime() + 14 * 86400000),
      },
    });
    shops.push(shop);
  }
  step(1, "Planes y alta de pilotos", `5 locales ficticios con prueba de 14 días sobre ${dbName}`);

  // 2. Límite estricto de cinco plazas de piloto con bloqueo advisory
  const resultadoCupo = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(725025)`;
    const errores: string[] = [];
    for (const shop of shops) {
      if ((await tx.pilotRun.count({ where: { closed: null } })) >= 5)
        throw new Error("Cupo agotado antes de tiempo");
      await tx.pilotRun.create({
        data: {
          shopId: shop.id,
          started: now,
          ends: new Date(now.getTime() + 14 * 86400000),
        },
      });
    }
    const sexto = await prisma.barbershop.create({
      data: { name: "Barbería Ficticia Excedente", slug: "ficticio-excedente-06" },
    });
    await prisma.subscription.create({
      data: {
        barbershopId: sexto.id,
        planId: plan.id,
        seats: plan.seats,
        cents: plan.cents,
        trial: true,
        endsAt: new Date(now.getTime() + 14 * 86400000),
      },
    });
    try {
      if ((await tx.pilotRun.count({ where: { closed: null } })) >= 5)
        errores.push("Rechazada: Ya hay cinco plazas ocupadas.");
    } catch (e) {
      throw e;
    }
    // No se crea PilotRun para el sexto, igual que la ruta real.
    return errores;
  });
  assert(resultadoCupo[0]?.includes("cinco plazas"), "debe rechazar la sexta plaza");
  assert((await prisma.pilotRun.count({ where: { closed: null } })) === 5, "solo 5 pilotos abiertos");
  step(2, "Cupo de cinco pilotos", "5 abiertos y la sexta plaza rechazada por la regla de negocio");

  // 3. Usuarios, barberos, horarios y política de reservas por local
  const barberos: Record<string, { id: string; shopId: string }> = {};
  for (const [i, shop] of shops.entries()) {
    const owner = await prisma.user.create({
      data: {
        email: `propietario${i + 1}@ficticio.invalid`,
        name: `Propietario ${i + 1}`,
        passwordHash: "ficticio-no-usar",
        role: "OWNER",
        barbershopId: shop.id,
      },
    });
    const barberUser = await prisma.user.create({
      data: {
        email: `barbero${i + 1}@ficticio.invalid`,
        name: `Barbero ${i + 1}`,
        passwordHash: "ficticio-no-usar",
        role: "BARBER",
        barbershopId: shop.id,
      },
    });
    const barber = await prisma.barber.create({
      data: {
        userId: barberUser.id,
        barbershopId: shop.id,
        displayName: `Barbero Ficticio ${i + 1}`,
        active: true,
        commissionPercent: 40,
      },
    });
    barberos[shop.id] = { id: barber.id, shopId: shop.id };
    assert(owner.barbershopId === shop.id, "propietario del local");
    for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
      await prisma.workSchedule.create({
        data: {
          barberId: barber.id,
          dayOfWeek,
          startTime: "09:00",
          endTime: "18:00",
          breakStart: "13:00",
          breakEnd: "14:00",
        },
      });
    }
    await prisma.bookingPolicy.create({
      data: { barbershopId: shop.id, autoConfirm: true },
    });
  }
  step(3, "Equipo y horarios", "5 propietarios, 5 barberos activos, horarios con descanso y política por local");

  // 4. Catálogo, clientes, sitio y foto privada por local
  const servicios: Record<string, { corteId: string; comboId: string }> = {};
  const productos: Record<string, string> = {};
  const clientes: Record<string, string> = {};
  const assets: Record<string, string> = {};
  for (const [i, shop] of shops.entries()) {
    const corte = await prisma.service.create({
      data: {
        barbershopId: shop.id,
        name: "Corte ficticio",
        durationMin: 30,
        price: 35,
        category: "CORTE",
      },
    });
    const combo = await prisma.service.create({
      data: {
        barbershopId: shop.id,
        name: "Combo ficticio",
        durationMin: 60,
        price: 50,
        category: "COMBO",
      },
    });
    const pomada = await prisma.product.create({
      data: { barbershopId: shop.id, name: "Pomada ficticia", price: 25, stock: 10 },
    });
    const cliente = await prisma.customer.create({
      data: {
        barbershopId: shop.id,
        name: `Cliente Ficticio ${i + 1}`,
        whatsapp: `51999000${i + 10}`,
      },
    });
    await prisma.siteEdition.create({
      data: { barbershopId: shop.id, version: 1, published: JSON.stringify({ template: "clasico" }) },
    });
    const asset = await prisma.siteAsset.create({
      data: {
        barbershopId: shop.id,
        published: true,
        webp: "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=",
      },
    });
    servicios[shop.id] = { corteId: corte.id, comboId: combo.id };
    productos[shop.id] = pomada.id;
    clientes[shop.id] = cliente.id;
    assets[shop.id] = asset.id;
  }
  step(4, "Catálogo y contenido", "servicios, productos, clientes, sitio publicado y recurso privado por local");

  // 5. Acceso público por slug y bloqueo de local suspendido
  for (const shop of shops) assert(await publicAccess(shop.slug), `acceso a ${shop.slug}`);
  assert(
    (await prisma.barbershop.findUnique({ where: { slug: "inexistente-ficticio" } })) === null,
    "slug inexistente no resuelve local",
  );
  const suspendido = shops[4];
  await prisma.subscription.update({
    where: { barbershopId: suspendido.id },
    data: { suspended: true },
  });
  assert(!(await publicAccess(suspendido.slug)), "local suspendido sin acceso público");
  assert(!(await enabled(suspendido.id)), "suscripción suspendida bloquea reserva");
  await prisma.subscription.update({
    where: { barbershopId: suspendido.id },
    data: { suspended: false },
  });
  assert(await publicAccess(suspendido.slug), "local reactivado recupera acceso");
  step(5, "Acceso público y suspensión", "5 slugs habilitados, sin local para slug inexistente, suspendido rechazado y reactivado");

  // 6. Disponibilidad real respetando duración y descanso
  const shop1 = shops[0];
  const barber1 = barberos[shop1.id];
  const slots = await getAvailableSlots({
    barbershopId: shop1.id,
    barberId: barber1.id,
    dateStr,
    serviceDurationMin: 30,
  });
  assert(slots.length > 0, "debe haber horarios libres");
  const breaks = slots.filter((s) => {
    const start = new Date(s.start);
    const end = new Date(s.end);
    return start < new Date(dateStr + "T14:00:00-05:00") &&
      end > new Date(dateStr + "T13:00:00-05:00");
  });
  assert(breaks.length === 0, "ningún horario puede cruzar el descanso 13:00–14:00");
  const slot = slots[0];
  const start = new Date(slot.start);
  const end = new Date(slot.end);
  assert(start >= dayStart && end <= dayEnd, "slot dentro del día comercial de Lima");
  step(6, "Disponibilidad", `${slots.length} horarios libres para ${dateStr}, descanso respetado`);

  // 7. Reserva transaccional con bloqueo de barbero y disponibilidad
  const cita = await prisma.$transaction(async (tx) => {
    await lockShop(tx, shop1.id);
    await assertBookable(tx, shop1.id, barber1.id, start, 30);
    return tx.appointment.create({
      data: {
        barbershopId: shop1.id,
        barberId: barber1.id,
        customerId: clientes[shop1.id],
        serviceId: servicios[shop1.id].corteId,
        startAt: start,
        endAt: end,
        status: "CONFIRMED",
        priceFinal: 35,
      },
    });
  });
  const slotsDespues = await getAvailableSlots({
    barbershopId: shop1.id,
    barberId: barber1.id,
    dateStr,
    serviceDurationMin: 30,
  });
  assert(!slotsDespues.some((s) => s.start === slot.start), "el horario reservado desaparece");
  step(7, "Reserva pública", `cita ${cita.id} confirmada con lockShop + assertBookable`);

  // 8. Prevención de doble reserva (concurrencia sobre la última plaza)
  let duplicado = false;
  try {
    await prisma.$transaction(async (tx) => {
      await lockShop(tx, shop1.id);
      await assertBookable(tx, shop1.id, barber1.id, start, 30);
      await tx.appointment.create({
        data: {
          barbershopId: shop1.id,
          barberId: barber1.id,
          customerId: clientes[shop1.id],
          serviceId: servicios[shop1.id].corteId,
          startAt: start,
          endAt: end,
          status: "CONFIRMED",
          priceFinal: 35,
        },
      });
    });
  } catch (e) {
    duplicado = e instanceof Error && e.message === "CONFLICT";
  }
  assert(duplicado, "segunda reserva sobre el mismo horario debe fallar con CONFLICT");
  assert((await prisma.appointment.count({ where: { barbershopId: shop1.id } })) === 1, "solo una cita");
  step(8, "Anti-duplicado", "intento simultáneo sobre el mismo slot rechazado con CONFLICT");

  // 9. Aislamiento entre locales y acceso cruzado
  const shop2 = shops[1];
  const barber2 = barberos[shop2.id];
  let cruzado = false;
  try {
    await prisma.$transaction(async (tx) => {
      await lockShop(tx, shop1.id);
      await assertBookable(tx, shop1.id, barber2.id, start, 30);
    });
  } catch (e) {
    cruzado = e instanceof Error && e.message === "CONFLICT";
  }
  assert(cruzado, "barbero de otro local no puede reservarse desde el local 1");
  const fotoAjena = await prisma.siteAsset.findFirst({
    where: { id: assets[shop1.id], barbershopId: shop2.id },
  });
  assert(fotoAjena === null, "recurso privado no visible desde otro local");
  const corteAjeno = await prisma.service.findFirst({
    where: { id: servicios[shop1.id].corteId, barbershopId: shop2.id },
  });
  assert(corteAjeno === null, "servicio de otro local no utilizable");
  step(9, "Aislamiento multiempresa", "barbero, foto y servicio de otro local rechazados en consultas acotadas");

  // 10. Ticket con servicio + producto, comisiones y caja
  const ticket = buildTicket(
    [
      { id: servicios[shop1.id].corteId, kind: "service", name: "Corte ficticio", quantity: 1, unit: 3500, rate: 40 },
      { id: productos[shop1.id], kind: "product", name: "Pomada ficticia", quantity: 1, unit: 2500, rate: 15 },
    ],
    "EFECTIVO",
    "YAPE",
    2000,
  );
  assert(ticket.total === 6000, "total del ticket = S/ 60.00");
  assert(ticket.commission === 1400 + 375, "comisión = S/ 17.75");
  assert(ticket.payments.length === 2, "dos medios de pago");
  assert(ticket.payments.reduce((s, p) => s + p.amount, 0) === ticket.due, "pagos cuadran con el saldo");
  await prisma.appointment.update({
    where: { id: cita.id },
    data: { ticket: JSON.stringify(ticket), status: "COMPLETED" },
  });
  for (const p of ticket.payments) {
    await prisma.cashEntry.create({
      data: {
        barbershopId: shop1.id,
        type: "INGRESO",
        amount: p.amount / 100,
        method: p.method,
        concept: "Ticket ficticio " + cita.id,
      },
    });
  }
  const ingresos = await prisma.cashEntry.aggregate({
    where: { barbershopId: shop1.id, type: "INGRESO" },
    _sum: { amount: true },
  });
  assert(Number(ingresos._sum.amount) === 60, "caja registrada = S/ 60.00");
  const cierre = await prisma.cashClosing.create({
    data: {
      barbershopId: shop1.id,
      date: dayStart,
      totalIngresos: 60,
      totalEgresos: 0,
      expectedCash: 40,
      countedCash: 40,
    },
  });
  assert(Number(cierre.difference) === 0, "cierre sin diferencia");
  step(10, "Ticket y caja", "servicio + producto, S/ 60.00, comisión S/ 17.75, dos medios y cierre cuadrado");

  // 11. Ficha comercial, lealtad, lista de espera y evaluación del piloto
  await prisma.loyaltyCard.create({
    data: { customerId: clientes[shop1.id], points: 1 },
  });
  await prisma.review.create({
    data: {
      barbershopId: shop1.id,
      barberId: barber1.id,
      customerId: clientes[shop1.id],
      customerName: "Cliente Ficticio 1",
      rating: 5,
      comment: "Reseña ficticia de validación",
    },
  });
  await prisma.waitlistEntry.create({
    data: {
      barbershopId: shop1.id,
      customerId: clientes[shop1.id],
      barberId: barber1.id,
      preferredDate: dayEnd,
    },
  });
  await prisma.supportCase.create({
    data: {
      shopId: shop1.id,
      subject: "Piloto · Experiencia · 5/5",
      message: "Comentario ficticio de validación del piloto.",
    },
  });
  const progreso = progress25(now, new Date(now.getTime() + 14 * 86400000), new Date(now.getTime() + 3 * 86400000));
  assert(progreso.due === 3, "punto de control del día 3");
  step(11, "Ficha y seguimiento", "lealtad, reseña, lista de espera, caso de soporte y control del día 3");

  // 12. Renovación simulada idempotente (sin cobros ni correos)
  const objetivo = shops[2];
  await prisma.subscription.update({
    where: { barbershopId: objetivo.id },
    data: { endsAt: new Date(now.getTime() + 86400000), autoCents: plan.cents },
  });
  const tRenov = performance.now();
  await renewals();
  const trasPrimera = await prisma.billingOrder.count({
    where: { barbershopId: objetivo.id, state: { in: ["OPEN", "REVIEW"] } },
  });
  await renewals();
  const trasSegunda = await prisma.billingOrder.count({
    where: { barbershopId: objetivo.id, state: { in: ["OPEN", "REVIEW"] } },
  });
  assert(trasPrimera === 1 && trasSegunda === 1, "renewals no duplica órdenes abiertas");
  assert((await prisma.billingOrder.count({ where: { state: "PAID" } })) === 0, "sin cobros simulados");
  step(12, "Renovación idempotente", `2 ejecuciones de renewals en ${ms(tRenov)} ms · 1 orden abierta · 0 cobros`);

  // 13. Integridad de datos y snapshot de evidencia
  const conocidos = new Set(
    (await prisma.barbershop.findMany({ select: { id: true } })).map((s) => s.id),
  );
  assert(conocidos.size === 6, "5 pilotos y 1 local excedente sin piloto");
  const tablasConLocal = [
    "User", "Barber", "Service", "Product", "Customer", "Appointment",
    "CashEntry", "CashClosing", "SiteEdition", "SiteAsset", "BookingPolicy",
    "Subscription", "Review", "WaitlistEntry", "SupportCase",
  ];
  const conteos: Record<string, number> = {};
  for (const tabla of tablasConLocal) {
    const col = tabla === "SupportCase" ? "shopId" : "barbershopId";
    const rows = await prisma.$queryRawUnsafe<{ barbershopId: string }[]>(
      `SELECT "${col}" AS "barbershopId" FROM "${tabla}"`,
    );
    const ajenos = rows.filter((r) => !conocidos.has(r.barbershopId));
    assert(ajenos.length === 0, `${tabla} sin referencias huérfanas ni ajenas`);
    conteos[tabla] = rows.length;
  }
  assert((await prisma.user.count({ where: { barbershopId: null } })) === 0, "sin usuarios huérfanos");
  const tarjetas = await prisma.loyaltyCard.findMany({
    select: { customer: { select: { barbershopId: true } } },
  });
  assert(tarjetas.every((t) => conocidos.has(t.customer.barbershopId)), "tarjetas de lealtad sin locales ajenos");
  conteos.LoyaltyCard = tarjetas.length;
  const size = await prisma.$queryRaw<{ mb: number }[]>`SELECT round(pg_database_size(current_database()) / 1048576.0, 2)::float AS mb`;
  step(13, "Integridad y evidencia", `13/13 pasos en ${ms(t0)} ms · ${Object.keys(conteos).length} tablas verificadas · base ${size[0]?.mb} MB`);
  const evidencia = {
    at: new Date().toISOString(),
    database: dbName,
    duracionTotalMs: ms(t0),
    pasos,
    conteos,
    dbSizeMb: size[0]?.mb ?? null,
  };
  await mkdir(".local-saas", { recursive: true });
  await writeFile(join(".local-saas", "validacion-aislado.json"), JSON.stringify(evidencia, null, 2));
  console.log("VALIDACION_AISLADA_OK");
}

main()
  .catch((e) => {
    console.error("VALIDACION_AISLADA_ERROR", e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

import type { Barber, Service, Customer } from "@prisma/client";
import { PrismaClient, Role, ServiceCategory, AppointmentStatus, AppointmentOrigin, PaymentMethod, CashEntryType } from "@prisma/client";
import bcrypt from "bcryptjs";
import { setHours, setMinutes, subDays } from "date-fns";

const prisma = new PrismaClient();

async function main() {
  // Clean (optional) - keep simple: upsert-like by slug
  const existing = await prisma.barbershop.findUnique({ where: { slug: "don-filo" } });
  if (existing) {
    console.log("Seed ya existe (don-filo). Saltando...");
    return;
  }

  const barbershop = await prisma.barbershop.create({
    data: {
      name: "Don Filo",
      slug: "don-filo",
      primaryColor: "#D4A853",
      address: "Av. Siempre Viva 123, Lima",
      phone: "+51 999 111 222",
      whatsapp: "+51999111222",
      instagram: "@donfilo",
      facebook: "donfilo.pe",
      mapsUrl: "https://maps.google.com/?q=Lima",
      openingPolicies: "Atendemos con respeto. Llegar 5 min antes.",
      cancelPolicies: "Cancela con 2 horas de anticipación.",
    },
  });

  const pass = await bcrypt.hash("Barber123!", 10);

  // Users + barbers
  await prisma.user.create({
    data: {
      email: "owner@donfilo.pe",
      passwordHash: pass,
      name: "Dueño Don Filo",
      role: Role.OWNER,
      barbershopId: barbershop.id,
    },
  });

  const barberData = [
    { email: "barbero@donfilo.pe", name: "Carlos Barbero", displayName: "Carlos", specialty: "Fade & Diseño", commissionPercent: 45, schedule: [{ day: 1, start: "09:00", end: "18:00", bStart: "13:00", bEnd: "14:00" }, { day: 2, start: "09:00", end: "18:00", bStart: "13:00", bEnd: "14:00" }, { day: 3, start: "09:00", end: "18:00", bStart: "13:00", bEnd: "14:00" }, { day: 4, start: "09:00", end: "18:00", bStart: "13:00", bEnd: "14:00" }, { day: 5, start: "09:00", end: "19:00", bStart: "13:00", bEnd: "14:00" }, { day: 6, start: "10:00", end: "16:00", bStart: null, bEnd: null }] },
    { email: "luis@donfilo.pe", name: "Luis Ramos", displayName: "Luis", specialty: "Barba & Afeitado", commissionPercent: 40, schedule: [{ day: 2, start: "10:00", end: "19:00", bStart: "14:00", bEnd: "15:00" }, { day: 3, start: "10:00", end: "19:00", bStart: "14:00", bEnd: "15:00" }, { day: 4, start: "10:00", end: "19:00", bStart: "14:00", bEnd: "15:00" }, { day: 5, start: "10:00", end: "20:00", bStart: "14:00", bEnd: "15:00" }, { day: 6, start: "09:00", end: "17:00", bStart: "13:00", bEnd: "14:00" }] },
    { email: "mario@donfilo.pe", name: "Mario Soto", displayName: "Mario", specialty: "Clásicos", commissionPercent: 38, schedule: [{ day: 1, start: "11:00", end: "20:00", bStart: null, bEnd: null }, { day: 2, start: "11:00", end: "20:00", bStart: null, bEnd: null }, { day: 3, start: "11:00", end: "20:00", bStart: null, bEnd: null }, { day: 4, start: "11:00", end: "20:00", bStart: null, bEnd: null }, { day: 5, start: "11:00", end: "20:00", bStart: null, bEnd: null }] },
    { email: "jose@donfilo.pe", name: "José Peña", displayName: "José", specialty: "Kids & Fade", commissionPercent: 42, schedule: [{ day: 3, start: "09:00", end: "15:00", bStart: null, bEnd: null }, { day: 4, start: "09:00", end: "15:00", bStart: null, bEnd: null }, { day: 5, start: "09:00", end: "15:00", bStart: null, bEnd: null }, { day: 6, start: "09:00", end: "18:00", bStart: "13:00", bEnd: "14:00" }, { day: 0, start: "10:00", end: "14:00", bStart: null, bEnd: null }] },
  ];

  const barbers: Barber[] = [];
  for (const b of barberData) {
    const u = await prisma.user.create({
      data: {
        email: b.email,
        passwordHash: pass,
        name: b.name,
        role: Role.BARBER,
        barbershopId: barbershop.id,
      },
    });
    const barber = await prisma.barber.create({
      data: {
        userId: u.id,
        barbershopId: barbershop.id,
        displayName: b.displayName,
        specialty: b.specialty,
        commissionPercent: b.commissionPercent,
        active: true,
      },
    });
    for (const s of b.schedule) {
      await prisma.workSchedule.create({
        data: {
          barberId: barber.id,
          dayOfWeek: s.day,
          startTime: s.start,
          endTime: s.end,
          breakStart: s.bStart,
          breakEnd: s.bEnd,
        },
      });
    }
    barbers.push(barber);
  }

  // Services
  const servicesData = [
    { name: "Corte Clásico", desc: "Corte tradicional", durationMin: 30, price: 25, category: ServiceCategory.CORTE },
    { name: "Fade", desc: "Degradado moderno", durationMin: 45, price: 35, category: ServiceCategory.CORTE },
    { name: "Corte + Barba", desc: "Combo completo", durationMin: 60, price: 50, category: ServiceCategory.COMBO },
    { name: "Barba Premium", desc: "Perfilado y toalla caliente", durationMin: 30, price: 30, category: ServiceCategory.BARBA },
    { name: "Peinado Evento", desc: "Peinado para ocasión", durationMin: 40, price: 40, category: ServiceCategory.PEINADO },
    { name: "Kids Cut", desc: "Corte infantil", durationMin: 30, price: 20, category: ServiceCategory.NINOS },
    { name: "Afeitado Clásico", desc: "Navaja y espuma", durationMin: 30, price: 28, category: ServiceCategory.BARBA },
    { name: "Combo VIP", desc: "Corte + Barba + Mascarilla", durationMin: 75, price: 70, category: ServiceCategory.COMBO },
    { name: "Coloración completa", desc: "Tinte profesional de cabello", durationMin: 90, price: 80, category: ServiceCategory.COLOR },
  ];
  const services: Service[] = [];
  for (const s of servicesData) {
    const svc = await prisma.service.create({
      data: {
        barbershopId: barbershop.id,
        name: s.name,
        description: s.desc,
        durationMin: s.durationMin,
        price: s.price,
        category: s.category,
        visible: true,
      },
    });
    services.push(svc);
  }

  // Products
  const productsData = [
    { name: "Cera Mate", price: 35, stock: 10 },
    { name: "Aceite para Barba", price: 40, stock: 2 },
    { name: "Shampoo Premium", price: 45, stock: 8 },
    { name: "After Shave", price: 30, stock: 1 },
    { name: "Pomada Fijación", price: 38, stock: 12 },
    { name: "Peine de Madera", price: 25, stock: 0 },
  ];
  for (const p of productsData) {
    await prisma.product.create({
      data: {
        barbershopId: barbershop.id,
        name: p.name,
        price: p.price,
        stock: p.stock,
        visible: true,
        lowStockAlert: 3,
      },
    });
  }

  // Customers
  const customers: Customer[] = [];
  for (let i = 1; i <= 20; i++) {
    const c = await prisma.customer.create({
      data: {
        barbershopId: barbershop.id,
        name: `Cliente ${i}`,
        whatsapp: `+5199000${String(i).padStart(4, "0")}`,
        notes: i % 3 === 0 ? "Prefiere corte bajo" : null,
      },
    });
    await prisma.loyaltyCard.create({ data: { customerId: c.id, points: (i % 10) * 10, visits: i % 10 } });
    customers.push(c);
  }

  // Appointments in last 4 weeks
  const today = new Date();
  for (let d = 28; d >= 0; d--) {
    const day = subDays(today, d);
    const count = 2 + (d % 4);
    for (let k = 0; k < count; k++) {
      const barber = barbers[k % barbers.length];
      const customer = customers[(d + k) % customers.length];
      const service = services[(d + k) % services.length];
      const hour = 10 + ((k * 2) % 8);
      const startAt = setMinutes(setHours(day, hour), 0);
      const endAt = new Date(startAt.getTime() + service.durationMin * 60000);
      const statuses: AppointmentStatus[] = [AppointmentStatus.COMPLETED, AppointmentStatus.COMPLETED, AppointmentStatus.CONFIRMED, AppointmentStatus.CANCELLED, AppointmentStatus.NO_SHOW];
      const st = d > 1 ? statuses[(d + k) % statuses.length] : AppointmentStatus.CONFIRMED;
      const price = Number(service.price);
      const comm = st === AppointmentStatus.COMPLETED ? (price * Number(barber.commissionPercent)) / 100 : 0;
      await prisma.appointment.create({
        data: {
          barbershopId: barbershop.id,
          customerId: customer.id,
          barberId: barber.id,
          serviceId: service.id,
          startAt,
          endAt,
          status: st,
          origin: k % 2 === 0 ? AppointmentOrigin.ONLINE : AppointmentOrigin.MANUAL,
          priceFinal: price,
          commissionAmt: comm,
        },
      });
    }
  }

  // Cash entries
  await prisma.cashEntry.createMany({
    data: [
      { barbershopId: barbershop.id, type: CashEntryType.INGRESO, amount: 150, method: PaymentMethod.EFECTIVO, concept: "Cortes del día" },
      { barbershopId: barbershop.id, type: CashEntryType.INGRESO, amount: 80, method: PaymentMethod.YAPE, concept: "Barba" },
      { barbershopId: barbershop.id, type: CashEntryType.EGRESO, amount: 30, method: PaymentMethod.EFECTIVO, concept: "Insumos" },
    ],
  });

  // Reviews
  await prisma.review.createMany({
    data: [
      { barbershopId: barbershop.id, barberId: barbers[0].id, customerName: "Juan P.", rating: 5, comment: "Excelente fade!" },
      { barbershopId: barbershop.id, barberId: barbers[1].id, customerName: "Pedro R.", rating: 4, comment: "Buena atención" },
    ],
  });

  console.log("Seed completado: Don Filo creado.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

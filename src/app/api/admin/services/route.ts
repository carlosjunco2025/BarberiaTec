import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { z } from "zod";
import { ServiceCategory } from "@prisma/client";

const serviceSchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().optional().nullable(),
  durationMin: z.number().int().min(5),
  price: z.number().min(0),
  category: z.enum(ServiceCategory),
  visible: z.boolean().optional(),
});

export async function GET() {
  const authz = await requireAdmin();
  if (!authz)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!authz.barbershopId)
    return NextResponse.json({ error: "No barbershop" }, { status: 400 });
  const services = await prisma.service.findMany({
    where: { barbershopId: authz.barbershopId },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(services);
}

export async function POST(req: Request) {
  const authz = await requireAdmin();
  if (!authz)
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!authz.barbershopId)
    return NextResponse.json({ error: "No barbershop" }, { status: 400 });
  if (authz.role === "RECEPTION")
    return NextResponse.json(
      { error: "Se requiere propietario" },
      { status: 403 },
    );
  const json = await req.json().catch(() => null);
  const parsed = serviceSchema.safeParse(json);
  if (!parsed.success)
    return NextResponse.json(
      { error: "Datos inválidos", details: parsed.error.flatten() },
      { status: 400 },
    );
  const s = await prisma.service.create({
    data: {
      barbershopId: authz.barbershopId,
      name: parsed.data.name,
      description: parsed.data.description ?? null,
      durationMin: parsed.data.durationMin,
      price: parsed.data.price,
      category: parsed.data.category,
      visible: parsed.data.visible ?? true,
    },
  });
  return NextResponse.json(s, { status: 201 });
}

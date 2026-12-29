import { readJson } from "@/server/guard";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { publicAccess } from "@/server/saas";
import { demo, lockShop } from "@/server/retention";
import { cancellationState } from "@/lib/retention";
export async function POST(
  req: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (
    !demo() ||
    !(await publicAccess(slug)) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return new Response(null, { status: 403 });
  const json = await readJson(req);
  if (!json.ok) return new Response(null, { status: json.status });
  const input = z
    .object({
      token: z.string().min(12).max(128),
      action: z.enum(["pay", "cancel"]),
    })
    .safeParse(json.value);
  if (!input.success) return new Response(null, { status: 400 });
  const shop = await prisma.barbershop.findUniqueOrThrow({ where: { slug } });
  const ok = await prisma.$transaction(async (tx) => {
    await lockShop(tx, shop.id);
    const a = await tx.appointment.findFirst({
      where: {
        publicToken: input.data.token,
        barbershopId: shop.id,
        status: { in: ["PENDING", "CONFIRMED"] },
        arrivedAt: null,
      },
      include: { deposit: true },
    });
    const now = new Date();
    if (!a?.deposit || a.startAt <= now) return false;
    const d = a.deposit;
    const pay = input.data.action === "pay";
    if (
      pay &&
      (a.status !== "PENDING" || d.state !== "waiting" || d.expiresAt <= now)
    )
      return false;
    const state = pay
      ? "paid"
      : cancellationState(d.state, a.startAt, d.freeHours, now);
    if (state === d.state) return false;
    const changed = await tx.appointmentDeposit.updateMany({
      where: { appointmentId: a.id, state: d.state },
      data: { state, ...(pay ? { paidAt: now } : { resolvedAt: now }) },
    });
    if (!changed.count) return false;
    await tx.appointment.update({
      where: { id: a.id },
      data: { status: pay ? "CONFIRMED" : "CANCELLED" },
    });
    return true;
  });
  return Response.json({ ok }, { status: ok ? 200 : 409 });
}

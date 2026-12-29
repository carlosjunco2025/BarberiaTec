import { operator } from "@/server/pilot";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { quota, loopback } from "@/server/guard";
import { gateway } from "@/server/payment";
import { cleanPhoto } from "@/server/site-photo";
import { event, lockShop, Rule } from "@/server/saas";
import { serial } from "@/server/founders";
import { z } from "zod";
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
export async function GET(req: Request) {
  if (!(await operator())) return fail("Acceso restringido", 403);
  const v = await prisma.voucher.findUnique({
    where: { orderId: new URL(req.url).searchParams.get("id") || "" },
  });
  if (!v) return fail("Sin comprobante", 404);
  return new Response(Buffer.from(v.image, "base64"), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "no-store,private",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
export async function POST(req: Request) {
  const user = (await auth())?.user;
  if (!user?.barbershopId || user.role !== "OWNER" || gateway())
    return fail("No disponible", 403);
  const barbershopId = user.barbershopId;
  if (!(await quota("voucher:" + barbershopId, 10, 3600)))
    return fail("Espera antes de reintentar.", 429);
  const input = z
    .object({
      order: z.string().max(64),
      method: z.enum(["Yape", "Plin"]),
      ref: z
        .string()
        .trim()
        .toUpperCase()
        .regex(/^[A-Z0-9-]{4,50}$/),
      image: z.string().max(900000),
    })
    .safeParse(await req.json().catch(() => null));
  if (!input.success)
    return fail("Revisa el número de operación y el archivo.");
  const { order, method, ref, image } = input.data;
  if (
    !loopback() &&
    !(method === "Yape" ? process.env.BT_YAPE_QR : process.env.BT_PLIN_QR)
  )
    return fail("Billetera no disponible.");
  const bytes = await cleanPhoto(image).catch(() => null);
  if (!bytes) return fail("Formato no admitido.");
  try {
    await prisma.$transaction(async (tx) => {
      await lockShop(tx, barbershopId);
      await serial(tx);
      const bill = await tx.billingOrder.findFirst({
        where: {
          id: order,
          barbershopId,
          state: "OPEN",
          subscription: {
            suspended: false,
            autoCents: null,
            cancelAtEnd: false,
          },
        },
      });
      if (
        !bill ||
        (await tx.quote.count({
          where: { orderId: order, until: { lte: new Date() } },
        }))
      )
        throw new Rule("Orden no disponible o caducada.");
      if (
        await tx.billingOrder.count({
          where: {
            OR: [{ reference: ref, state: "REVIEW" }, { receipt: ref }],
          },
        })
      )
        throw new Rule("Operación ya registrada.");
      await tx.voucher.create({
        data: { orderId: order, method, ref, image: bytes.toString("base64") },
      });
      await tx.billingOrder.update({
        where: { id: order },
        data: { state: "REVIEW", reference: ref },
      });
      await event(
        tx,
        user.email || "Propietario",
        method + " en revisión · " + order,
        barbershopId,
      );
    });
    return Response.json({ ok: true });
  } catch (e) {
    return fail(
      e instanceof Rule ? e.message : "Operación duplicada o no disponible.",
      409,
    );
  }
}

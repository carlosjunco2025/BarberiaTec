import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { gateway, provider } from "@/server/payment";
import { quota } from "@/server/guard";
import { z } from "zod";
export async function POST(req: Request) {
  const g = gateway();
  if (!g)
    return Response.json(
      { error: "Pago en línea desactivado." },
      { status: 503 },
    );
  const a = await auth();
  if (a?.user.role !== "OWNER" || !a.user.barbershopId)
    return new Response(null, { status: 403 });
  const data = z
    .object({ id: z.string().max(60) })
    .safeParse(await req.json().catch(() => null));
  if (!data.success) return new Response(null, { status: 400 });
  const bill = await prisma.billingOrder.findFirst({
    where: {
      id: data.data.id,
      state: "OPEN",
      barbershopId: a.user.barbershopId,
      subscription: { autoCents: null, suspended: false, cancelAtEnd: false },
    },
  });
  if (!bill) return new Response(null, { status: 409 });
  if (!(await quota("checkout:" + bill.id, 5, 300)))
    return new Response(null, { status: 429 });
  try {
    const url = g.origin + "/suscripcion";
    const result = await provider("/checkout/preferences", g.key, {
      external_reference: "bt_" + bill.id,
      items: [
        {
          id: bill.id,
          title: "BarberiaTec · " + bill.planName,
          quantity: 1,
          currency_id: "PEN",
          unit_price: bill.cents / 100,
        },
      ],
      back_urls: { success: url, failure: url, pending: url },
      expires: true,
      expiration_date_from: new Date().toISOString(),
      expiration_date_to: new Date(Date.now() + 900000).toISOString(),
    });
    const target = new URL(
      g.live ? result.init_point : result.sandbox_init_point,
    );
    if (
      target.protocol !== "https:" ||
      !/(^|\.)mercadopago\.(com|com\.pe)$/.test(target.hostname)
    )
      throw Error();
    return Response.json({ url: target.href });
  } catch {
    return Response.json(
      { error: "No se pudo abrir la pasarela." },
      { status: 502 },
    );
  }
}

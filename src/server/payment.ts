import { WebhookSignatureValidator } from "mercadopago";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { event, lockShop, settle, Rule } from "./saas";
import { loopback } from "./guard";

export function gateway() {
  const mode = process.env.MP_MODE;
  const key = process.env.MP_ACCESS_TOKEN,
    secret = process.env.MP_WEBHOOK_SECRET,
    collector = process.env.MP_COLLECTOR_ID;
  const origin = process.env.NEXTAUTH_URL;
  if (
    !key ||
    !secret ||
    !collector ||
    !origin ||
    !/^https:\/\//.test(origin) ||
    loopback()
  )
    return null;
  if (
    mode !== "sandbox" &&
    (mode !== "live" || process.env.MP_ENABLE_LIVE !== "yes")
  )
    return null;
  return {
    key,
    secret,
    collector,
    origin: new URL(origin).origin,
    live: mode === "live",
  };
}
export function authentic(req: Request, secret: string) {
  const dataId = new URL(req.url).searchParams.get("data.id"),
    xRequestId = req.headers.get("x-request-id");
  if (!dataId || !/^\d{1,25}$/.test(dataId) || !xRequestId) return null;
  try {
    WebhookSignatureValidator.validate({
      xSignature: req.headers.get("x-signature"),
      xRequestId,
      dataId,
      secret,
      toleranceSeconds: 300,
    });
    return dataId;
  } catch {
    return null;
  }
}
export async function provider(path: string, key: string, body?: unknown) {
  const r = await fetch("https://api.mercadopago.com" + path, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(9000),
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!r.ok) throw Error("Proveedor no disponible");
  return r.json();
}
const payment = z.object({
  id: z.union([z.string(), z.number()]),
  collector_id: z.union([z.string(), z.number()]),
  status: z.string(),
  currency_id: z.literal("PEN"),
  transaction_amount: z.number().positive(),
  live_mode: z.boolean(),
  external_reference: z.string().regex(/^bt_[a-z0-9]{10,60}$/),
  transaction_amount_refunded: z.number().optional(),
});
export function matched(
  data: unknown,
  id: string,
  collector: string,
  live: boolean,
) {
  const result = payment.safeParse(data);
  if (!result.success) return null;
  const p = result.data;
  if (
    String(p.id) !== id ||
    String(p.collector_id) !== collector ||
    p.live_mode !== live
  )
    return null;
  return p;
}
export async function reconcile(p: NonNullable<ReturnType<typeof matched>>) {
  const id = p.external_reference.slice(3);
  const row = await prisma.billingOrder.findUnique({ where: { id } });
  if (!row) return;
  await prisma.$transaction(async (tx) => {
    const barbershopId = row.barbershopId;
    await lockShop(tx, barbershopId);
    const bill = await tx.billingOrder.findUniqueOrThrow({ where: { id } });
    const sub = await tx.subscription.findUniqueOrThrow({
      where: { barbershopId },
    });
    const receipt = "MP-" + p.id;
    const review = async (reason: string) => {
      const detail = "Revisar " + receipt + " · " + reason + " · " + id;
      if (
        !(await tx.platformEvent.findFirst({
          where: { shopId: barbershopId, detail },
        }))
      )
        await event(tx, "Mercado Pago", detail, barbershopId);
    };
    if (p.status !== "approved" || p.transaction_amount_refunded) {
      if (
        ["refunded", "charged_back", "in_mediation"].includes(p.status) ||
        p.transaction_amount_refunded
      )
        await review("devolución o disputa");
      return;
    }
    if (bill.state === "PAID" && bill.receipt === receipt) return;
    if (
      bill.state !== "OPEN" ||
      sub.suspended ||
      sub.cancelAtEnd ||
      Math.round(p.transaction_amount * 100) !== bill.cents
    )
      return review("orden, estado o importe");
    try {
      await settle(tx, sub, bill, receipt, "Mercado Pago");
    } catch (e) {
      if (e instanceof Rule) return review(e.message);
      throw e;
    }
  });
}

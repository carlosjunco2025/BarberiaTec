import { randomUUID } from "node:crypto";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { lockShop, Rule } from "./saas";
import { input, runTest } from "./peru-test";
import {
  providers,
  codes,
  labels,
  amounts,
  sol,
  type Provider,
} from "../lib/test-payments";

const submission = input.extend({
  provider: z.enum(["taypi", "culqi", "demo"]),
});
type Payment = z.infer<typeof submission>;
type Adapter = (
  request: Payment,
  cents: number,
  shop: string,
) => Promise<{
  id: string;
  status: string;
  reference: string;
  image?: string | null;
}>;
const adapters: Record<Provider, Adapter> = {
  taypi: (d, c, s) => runTest({ ...d, provider: "taypi" }, c, s),
  culqi: (d, c, s) => runTest({ ...d, provider: "culqi" }, c, s),
  demo: async (d) => ({
    id: d.payment ?? randomUUID(),
    reference: "DEMO-" + d.attempt.slice(0, 12),
    status: d.payment ? (d.scenario ?? "completed") : "pending",
  }),
};
const mutation = z
  .object({
    action: z.enum(["refund", "match", "duplicate", "expire"]),
    id: z.string().min(1).max(100),
    revision: z.number().int().nonnegative(),
    amount: z
      .string()
      .regex(/^\d{1,6}(\.\d{1,2})?$/)
      .optional(),
  })
  .strict();
export const labInput = z.union([submission, mutation]);
export async function operate(
  d: z.infer<typeof labInput>,
  barbershopId: string,
  actor: string,
) {
  const event = (detail: string) => ({ create: { detail, actor } });
  if ("action" in d) {
    return prisma.$transaction(async (tx) => {
      await lockShop(tx, barbershopId);
      const row = await tx.testPayment.findFirst({
        where: { barbershopId, id: d.id },
      });
      if (!row || row.revision !== d.revision)
        throw new Rule(
          "Operación no disponible o modificada. Actualiza el historial.",
        );
      const update = async (
        detail: string,
        changes: {
          status?: string;
          reported?: number | null;
          refunded?: number;
          duplicates?: number;
        },
      ) => {
        await tx.testPayment.update({
          where: { id: row.id },
          data: {
            ...changes,
            revision: { increment: 1 },
            events: event(detail),
          },
        });
        return { message: detail };
      };
      if (d.action === "duplicate")
        return update("Duplicado bloqueado · sin segundo ingreso", {
          duplicates: row.duplicates + 1,
        });
      if (
        d.action === "expire" &&
        row.mode === "local" &&
        row.status === "pending"
      )
        return update("QR vencido", { status: "expired" });
      if (row.status !== "completed" || !d.amount)
        throw new Rule("Solo puedes ajustar pagos aprobados.");
      const amount = Math.round(Number(d.amount) * 100);
      const { net, retained } = amounts(row);
      if (d.action === "refund") {
        if (amount < 1 || amount > retained)
          throw new Rule("Revisa el saldo disponible para reembolso.");
        return update(
          "Reembolso simulado · " + sol(amount) + " · volver a conciliar",
          { refunded: row.refunded + amount, reported: null },
        );
      }
      if (d.action !== "match") throw new Rule("Acción no disponible.");
      return update(
        "Liquidación simulada · " +
          sol(amount) +
          (net === amount
            ? " · conciliada"
            : " · diferencia " + sol(amount - net)),
        { reported: amount },
      );
    });
  }
  const config = providers[d.provider];
  if (
    (d.mode === "sandbox" && (d.provider === "demo" || d.scenario)) ||
    (!config.qr && d.payment)
  )
    throw new Rule("Modo no disponible.");
  const row = await prisma.$transaction(async (tx) => {
    await lockShop(tx, barbershopId);
    const policy = await tx.testPolicy.findUnique({ where: { barbershopId } });
    if (!(policy?.enabled ?? codes).includes(d.provider))
      throw new Rule("Pasarela desactivada por la central.");
    const previous = await tx.testPayment.findUnique({
      where: { barbershopId_attempt: { barbershopId, attempt: d.attempt } },
    });
    if (previous) {
      if (
        previous.provider !== d.provider ||
        previous.mode !== d.mode ||
        previous.status !== "pending" ||
        !d.payment ||
        previous.externalId !== d.payment ||
        previous.serviceId !== (d.service ?? null)
      ) {
        await tx.testPayment.update({
          where: { id: previous.id },
          data: {
            duplicates: { increment: 1 },
            events: event("Intento repetido bloqueado"),
          },
        });
        return null;
      }
      return previous;
    }
    if (d.payment) throw new Rule("QR no encontrado.");
    const sub = config.plan
      ? await tx.subscription.findUnique({
          where: { barbershopId },
          include: { plan: true },
        })
      : null;
    const service =
      !config.plan && d.service
        ? await tx.service.findFirst({
            where: { barbershopId, id: d.service, visible: true },
          })
        : null;
    const cents = sub?.plan.cents ?? service?.price.mul(100).toNumber();
    if (!cents || cents < 100 || cents > 9999999 || (config.plan && d.service))
      throw new Rule("Selecciona una tarifa disponible.");
    return tx.testPayment.create({
      data: {
        barbershopId,
        provider: d.provider,
        attempt: d.attempt,
        mode: d.mode,
        serviceId: service?.id,
        item: sub?.plan.name ?? service!.name,
        cents,
        bps: service ? (policy?.bps ?? 0) : 0,
        status: "processing",
        events: event("Solicitud creada · " + sol(cents)),
      },
    });
  });
  if (!row)
    throw new Rule("Intento repetido bloqueado. Consulta el historial.");
  const expired =
    row.mode === "local" && Date.now() - row.createdAt.getTime() >= 900000;
  let result: Awaited<ReturnType<Adapter>>;
  try {
    result = await adapters[d.provider](
      expired ? { ...d, scenario: "expired" } : d,
      row.cents,
      barbershopId,
    );
  } catch {
    if (!d.payment)
      await prisma.testPayment.update({
        where: { id: row.id },
        data: {
          status: "failed",
          revision: { increment: 1 },
          events: event("Proveedor sin confirmación"),
        },
      });
    throw new Rule(
      "Sin confirmación. Revisa la configuración antes de repetir.",
    );
  }
  return prisma.$transaction(async (tx) => {
    await lockShop(tx, barbershopId);
    const current = await tx.testPayment.findUniqueOrThrow({
      where: { id: row.id },
    });
    if (current.status !== row.status || current.revision !== row.revision)
      throw new Rule("La respuesta ya fue procesada.");
    await tx.testPayment.update({
      where: { id: row.id },
      data: {
        status: result.status,
        externalId: result.id,
        reference: result.reference,
        revision: { increment: 1 },
        events: event(labels[result.status]),
      },
    });
    return { ...result, mode: d.mode, provider: d.provider, cents: row.cents };
  });
}

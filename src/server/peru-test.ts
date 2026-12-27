import { createHmac, randomUUID, randomInt } from "node:crypto";
import { z } from "zod";

export const input = z
  .object({
    provider: z.enum(["taypi", "culqi"]),
    mode: z.enum(["local", "sandbox"]),
    service: z.string().min(1).max(80).optional(),
    scenario: z.enum(["completed", "declined", "expired"]).optional(),
    payment: z.string().uuid().optional(),
    attempt: z.string().uuid(),
  })
  .strict();
type Test = z.infer<typeof input>;
function credentials(provider: Test["provider"]) {
  const taypi = provider === "taypi";
  const pk = taypi
    ? process.env.TAYPI_PUBLIC_KEY
    : process.env.CULQI_PUBLIC_KEY;
  const sk = taypi
    ? process.env.TAYPI_SECRET_KEY
    : process.env.CULQI_SECRET_KEY;
  const prefix = taypi ? "taypi_" : "";
  if (
    process.env.BT_PERU_SANDBOX !== "on" ||
    !pk ||
    !sk ||
    !pk.startsWith(prefix + "pk_test_") ||
    !sk.startsWith(prefix + "sk_test_") ||
    ![pk, sk].every((k) => /^[A-Za-z0-9_-]{16,180}$/.test(k))
  )
    return null;
  return { pk, sk };
}
export function available() {
  return { taypi: !!credentials("taypi"), culqi: !!credentials("culqi") };
}
const mac = (key: string, message: string) =>
  createHmac("sha256", key).update(message).digest("hex");
async function request(
  url: string,
  auth: string,
  body?: string,
  headers: Record<string, string> = {},
): Promise<unknown> {
  const r = await fetch(url, {
    method: body ? "POST" : "GET",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + auth,
      ...headers,
    },
    body,
  });
  if (!r.ok) throw Error("sandbox");
  return r.json();
}
const qr = z.object({
  payment_id: z.string().uuid(),
  status: z.enum(["pending", "completed", "expired", "cancelled"]),
  amount: z.union([z.string(), z.number()]).optional(),
  currency: z.literal("PEN").optional(),
  reference: z.string().optional(),
  qr_image: z
    .string()
    .max(500000)
    .regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/)
    .nullish(),
});
const charge = z.object({
  object: z.literal("charge"),
  id: z.string().regex(/^chr_test_[\w-]+$/),
  amount: z.number().int(),
  currency: z.literal("PEN").optional(),
  currency_code: z.literal("PEN").optional(),
  response_code: z.literal("venta_exitosa"),
  amount_refunded: z.literal(0),
  duplicated: z.literal(false).optional(),
  source: z.object({ id: z.string() }),
});
export async function runTest(data: Test, cents: number, shop: string) {
  if (!Number.isSafeInteger(cents) || cents < 100 || cents > 9999999)
    throw Error("importe");
  const { mode, provider, attempt, payment } = data;
  const local = mode === "local";
  const keys = local ? { pk: "", sk: "simulation" } : credentials(provider);
  if (!keys || (!local && data.scenario) || (provider === "culqi" && payment))
    throw Error("config");
  const reference =
    "BT-" + mac(keys.sk, [shop, cents, attempt].join(":")).slice(0, 26);
  const base = { mode, provider, reference, cents };
  if (provider === "taypi") {
    const path = "/api/v1/payments" + (payment ? "/" + payment : "");
    const amount = (cents / 100).toFixed(2);
    const body = payment
      ? ""
      : JSON.stringify({ amount, currency: "PEN", reference });
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = mac(
      keys.sk,
      [timestamp, payment ? "GET" : "POST", path, body].join("\n"),
    );
    const result = qr.parse(
      local
        ? {
            payment_id: payment ?? randomUUID(),
            amount,
            reference,
            currency: "PEN",
            status: payment
              ? data.scenario === "declined"
                ? "cancelled"
                : (data.scenario ?? "completed")
              : "pending",
          }
        : await request(
            "https://sandbox.taypi.pe" + path,
            keys.pk,
            body || undefined,
            {
              "Taypi-Timestamp": timestamp,
              "Taypi-Signature": signature,
              ...(!payment ? { "Idempotency-Key": attempt } : {}),
            },
          ),
    );
    if (
      (payment && result.payment_id !== payment) ||
      (result.reference !== undefined && result.reference !== reference) ||
      (result.amount !== undefined && Number(result.amount) !== cents / 100) ||
      (result.status === "completed" &&
        (!result.currency || !result.reference || result.amount === undefined))
    )
      throw Error("mismatch");
    return {
      ...base,
      id: result.payment_id,
      status: result.status,
      image: result.status === "pending" ? result.qr_image : null,
    };
  }
  const token = z
    .object({
      object: z.literal("token"),
      id: z.string().regex(/^ype_test_[\w-]+$/),
    })
    .parse(
      local
        ? { object: "token", id: "ype_test_demo" }
        : await request(
            "https://secure.culqi.com/v2/tokens/yape",
            keys.pk,
            JSON.stringify({
              number_phone: "900000001",
              otp: String(randomInt(100000, 1000000)),
              amount: String(cents),
            }),
          ),
    );
  if (local && data.scenario && data.scenario !== "completed")
    return { ...base, id: reference, status: data.scenario };
  const result = charge.parse(
    local
      ? {
          object: "charge",
          id: "chr_test_" + attempt,
          source: token,
          amount: cents,
          currency: "PEN",
          amount_refunded: 0,
          response_code: "venta_exitosa",
        }
      : await request(
          "https://api.culqi.com/v2/charges",
          keys.sk,
          JSON.stringify({
            amount: cents,
            currency_code: "PEN",
            email: "review@culqi.com",
            source_id: token.id,
            metadata: { order_id: reference },
          }),
        ),
  );
  if (
    result.amount !== cents ||
    result.source.id !== token.id ||
    !(result.currency || result.currency_code)
  )
    throw Error("mismatch");
  return { ...base, id: result.id, status: "completed" };
}

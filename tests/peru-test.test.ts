import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { available, input, runTest } from "../src/server/peru-test";
import { createHmac, randomUUID } from "node:crypto";
const attempt = randomUUID(),
  payment = randomUUID();
const t = { provider: "taypi", mode: "sandbox", attempt } as const;
const c = { ...t, provider: "culqi" } as const;
const mock = vi.fn();
const token = { object: "token", id: "ype_test_example" };
const charge = {
  object: "charge",
  id: "chr_test_example",
  source: token,
  amount: 3200,
  currency: "PEN",
  response_code: "venta_exitosa",
  amount_refunded: 0,
};
beforeEach(() => {
  vi.stubGlobal("fetch", mock);
  vi.stubEnv("BT_PERU_SANDBOX", "on");
  for (const p of ["CULQI", "TAYPI"]) {
    const prefix = p === "CULQI" ? "" : "taypi_";
    vi.stubEnv(p + "_PUBLIC_KEY", prefix + "pk_test_example1234");
    vi.stubEnv(p + "_SECRET_KEY", prefix + "sk_test_example1234");
  }
});
afterEach(() => {
  mock.mockReset();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
it("nunca solicita teléfono, OTP ni importe al navegador", () => {
  for (const field of ["otp", "number_phone", "cents", "shop"])
    expect(input.safeParse({ ...c, [field]: "123" }).success).toBe(false);
});
it("bloquea credenciales reales y modos no habilitados", async () => {
  vi.stubEnv("TAYPI_SECRET_KEY", "taypi_sk_live_example1234");
  vi.stubEnv("CULQI_PUBLIC_KEY", "pk_live_example1234");
  expect(available()).toEqual({ taypi: false, culqi: false });
  await expect(runTest(c, 3200, "a")).rejects.toThrow();
  await expect(runTest(t, 3200, "a")).rejects.toThrow();
  expect(mock).not.toHaveBeenCalled();
});
it("firma el cuerpo de TAYPI y verifica la consulta", async () => {
  mock.mockResolvedValueOnce(
    Response.json({ payment_id: payment, status: "pending" }),
  );
  const pending = await runTest(t, 3200, "a");
  const [url, init] = mock.mock.calls[0];
  expect(url).toBe("https://sandbox.taypi.pe/api/v1/payments");
  expect(init.headers["Taypi-Signature"]).toBe(
    createHmac("sha256", "taypi_sk_test_example1234")
      .update(
        [
          init.headers["Taypi-Timestamp"],
          "POST",
          "/api/v1/payments",
          init.body,
        ].join("\n"),
      )
      .digest("hex"),
  );
  const ok = {
    payment_id: payment,
    status: "completed",
    reference: pending.reference,
    currency: "PEN",
    amount: "32.00",
  };
  mock.mockResolvedValueOnce(Response.json(ok));
  expect((await runTest({ ...t, payment }, 3200, "a")).status).toBe(
    "completed",
  );
  expect(mock.mock.calls[1][0]).toBe(url + "/" + payment);
  mock.mockResolvedValueOnce(Response.json(ok));
  await expect(runTest({ ...t, payment }, 3200, "b")).rejects.toThrow();
  for (const patch of [
    { payment_id: randomUUID() },
    { currency: "USD" },
    { amount: "31.00" },
    { reference: undefined },
  ]) {
    mock.mockResolvedValueOnce(Response.json({ ...ok, ...patch }));
    await expect(runTest({ ...t, payment }, 3200, "a")).rejects.toThrow();
  }
});
it("tokeniza el teléfono ficticio y usa la clave secreta solo para el cargo", async () => {
  mock
    .mockResolvedValueOnce(Response.json(token))
    .mockResolvedValueOnce(Response.json(charge));
  expect((await runTest(c, 3200, "a")).status).toBe("completed");
  expect(mock.mock.calls[0][0]).toBe("https://secure.culqi.com/v2/tokens/yape");
  expect(JSON.parse(mock.mock.calls[0][1].body).number_phone).toBe("900000001");
  expect(mock.mock.calls[0][1].headers.Authorization).toContain("pk_test_");
  expect(mock.mock.calls[1][0]).toBe("https://api.culqi.com/v2/charges");
  expect(mock.mock.calls[1][1].headers.Authorization).toContain("sk_test_");
});
it("no confirma cargos ajenos, devueltos, duplicados o con diferencias", async () => {
  for (const patch of [
    { source: { id: "ype_test_other" } },
    { amount_refunded: 2 },
    { amount: 500 },
    { currency: "USD" },
    { duplicated: true },
    { id: "chr_live_id" },
    { response_code: "denegado" },
  ]) {
    mock
      .mockResolvedValueOnce(Response.json(token))
      .mockResolvedValueOnce(Response.json({ ...charge, ...patch }));
    await expect(runTest(c, 3200, "a")).rejects.toThrow();
  }
});
it("no envía cargos tras recibir un token de producción", async () => {
  mock.mockResolvedValueOnce(Response.json({ ...token, id: "ype_live_id" }));
  await expect(runTest(c, 3200, "a")).rejects.toThrow();
  expect(mock).toHaveBeenCalledTimes(1);
});
it("ejecuta ejemplos sin red", async () => {
  for (const d of [t, c]) await runTest({ ...d, mode: "local" }, 3200, "a");
  expect(mock).not.toHaveBeenCalled();
});

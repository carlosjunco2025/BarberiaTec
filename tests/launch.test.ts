import { describe, it, expect } from "vitest";
import { matched, authentic } from "../src/server/payment";
import { requestError } from "../src/server/guard";
describe("Controles comerciales", () => {
  const p = {
    id: 99,
    collector_id: 10,
    currency_id: "PEN",
    transaction_amount: 49,
    live_mode: false,
    external_reference: "bt_abcdefghij",
    status: "approved",
  };
  it("separa referencias, cuenta, moneda y entorno", () => {
    expect(matched(p, "99", "10", false)).toBeTruthy();
    expect(matched(p, "99", "10", true)).toBeNull();
    expect(matched(p, "99", "12", false)).toBeNull();
    expect(matched({ ...p, currency_id: "USD" }, "99", "10", false)).toBeNull();
    expect(matched(p, "100", "10", false)).toBeNull();
  });
  it("descarta notificaciones sin autenticar", () => {
    expect(
      authentic(
        new Request("https://example.test/api/mp/webhook?data.id=99"),
        "test",
      ),
    ).toBeNull();
  });
  it("valida origen, tamaño y tipo de las escrituras", () => {
    const request = (headers: Record<string, string>) =>
      requestError(
        new Request("https://local.test/api/platform", {
          method: "POST",
          headers,
        }),
      );
    expect(request({ "sec-fetch-site": "cross-site" })).toBe(403);
    expect(request({ "content-length": "50000" })).toBe(413);
    expect(request({ "content-type": "text/plain" })).toBe(415);
    expect(request({ "content-type": "application/json" })).toBe(0);
  });
});

import { describe, expect, it } from "vitest";
import { readJson, requestError } from "../src/server/guard";

function streamed(body: string, chunk = 8) {
  const bytes = new TextEncoder().encode(body);
  return new Request("http://localhost:3000/api/public/test", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: new ReadableStream({
      start(controller) {
        for (let i = 0; i < bytes.length; i += chunk)
          controller.enqueue(bytes.slice(i, i + chunk));
        controller.close();
      },
    }),
    duplex: "half",
  } as RequestInit);
}

describe("Límite real del cuerpo de peticiones", () => {
  it("rechaza cuerpos por chunks que superan el límite sin Content-Length", async () => {
    const req = streamed(JSON.stringify({ note: "x".repeat(100) }), 16);
    expect(req.headers.get("content-length")).toBeNull();
    const result = await readJson(req, 64);
    expect(result).toEqual({ ok: false, status: 413 });
  });

  it("acepta JSON válido dentro del límite y rechaza JSON inválido", async () => {
    const ok = await readJson(streamed('{"name":"Ada"}', 3), 64);
    expect(ok).toEqual({ ok: true, value: { name: "Ada" } });
    expect(await readJson(streamed("{roto", 2), 64)).toEqual({
      ok: false,
      status: 400,
    });
  });

  it("bloquea origen cruzado y tipo incorrecto en el proxy", () => {
    const cross = new Request("http://localhost:3000/api/public/test", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://otro-sitio.invalid",
      },
    });
    expect(requestError(cross)).toBe(403);
    const wrong = new Request("http://localhost:3000/api/public/test", {
      method: "POST",
      headers: { "content-type": "text/plain" },
    });
    expect(requestError(wrong)).toBe(415);
  });
});

import { afterEach, expect, it, vi } from "vitest";
import { requestError } from "../src/server/guard";

afterEach(() => { vi.unstubAllEnvs(); });

it("admite el alias local solo en desarrollo y con el puerto y host correctos", () => {
  vi.stubEnv("NODE_ENV", "development");
  vi.stubEnv("NEXTAUTH_URL", "http://127.0.0.1:3311");
  const check = (host = "localhost:3311", site = "same-origin") =>
    requestError(new Request("http://" + host + "/api/admin/diseno", {
      method: "POST",
      headers: {
        host,
        origin: "http://localhost:3311",
        "content-type": "application/json",
        "sec-fetch-site": site,
      },
    }));
  expect(check()).toBe(0);
  expect(check("localhost:3312")).toBe(403);
  expect(check("127.0.0.1:3311")).toBe(403);
  expect(check("localhost:3311", "cross-site")).toBe(403);
  vi.stubEnv("NODE_ENV", "production");
  expect(check()).toBe(403);
});

import { it, expect, vi, afterEach } from "vitest";
import { guestDay, publicReply } from "../src/lib/guest-help";
const shop = {
  name: "Demo",
  slug: "local",
  address: "Av. Central",
  phone: null,
  todayHours: "",
  weeklyHours: [],
};
afterEach(() => {
  vi.unstubAllGlobals();
});
it("interpreta días y fechas en hora de Lima", () => {
  const now = new Date("2027-01-01T04:10:00Z");
  expect(guestDay("hoy", now)).toBe("2026-12-31");
  expect(guestDay("manana", now)).toBe("2027-01-01");
  expect(guestDay("sabado", now)).toBe("2027-01-02");
  expect(guestDay("31/02/2027", now)).toBeNull();
});
it("no consulta datos privados ni envía el texto", async () => {
  const mock = vi.fn();
  vi.stubGlobal("fetch", mock);
  expect((await publicReply(shop, "¿Cuánto hay en caja?")).body).toContain(
    "pública",
  );
  expect((await publicReply(shop, "Ubicación")).body).toBe(shop.address);
  expect((await publicReply(shop, "Cancelar mi cita")).choices[0].url).toBe(
    "/local/mi-cita",
  );
  expect(mock).not.toHaveBeenCalled();
});
it("conserva fecha y profesional al elegir entre dos servicios", async () => {
  const requests: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    requests.push(url);
    if (url.endsWith("services"))
      return Response.json(
        ["Corte", "Barba"].map((name, id) => ({
          name,
          id: String(id),
          price: 30,
          durationMin: 30,
        })),
      );
    if (url.endsWith("barbers"))
      return Response.json([
        { displayName: "Diego Pérez", id: "dp" },
        { displayName: "Manuel", id: "m" },
      ]);
    return Response.json([{ start: "2030-01-01T15:00:00Z" }]);
  });
  const r = await publicReply(shop, "¿Hay cupos mañana con Diego?");
  const next = await publicReply(shop, "Barba", r, r.choices[1]);
  expect(next.choices[0].url).toBe(
    "/local/reservar?serviceId=1&barberId=dp&date=" + guestDay("manana"),
  );
  expect(
    requests.every(
      (u) => u.startsWith("/api/public/local/") && !u.includes("Diego"),
    ),
  ).toBe(true);
  expect(requests.filter((u) => u.includes("availability"))).toHaveLength(1);
});

it("no ofrece citas que el calendario no pueda seleccionar", async () => {
  const read = vi.fn(async () =>
    Response.json([{ id: "c", name: "Corte", price: 10, durationMin: 30 }]),
  );
  vi.stubGlobal("fetch", read);
  const result = await publicReply(shop, "Cupos el 10/10/2099");
  expect(result.body).toContain("14 días");
  expect(read).toHaveBeenCalledTimes(1);
});

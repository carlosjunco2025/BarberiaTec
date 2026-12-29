import { expect, it, vi } from "vitest";
const db = vi.hoisted(() => ({
  $transaction: vi.fn(async (queries: Promise<unknown>[]) => Promise.all(queries)),
  customer: { count: vi.fn(), findMany: vi.fn(), findFirst: vi.fn() },
  appointment: { count: vi.fn(), findMany: vi.fn() },
}));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
import { customerHistory, listCustomers } from "../src/server/customer-lists";

it("devuelve resúmenes paginados sin cargar historiales", async () => {
  db.customer.count.mockResolvedValue(26);
  db.customer.findMany.mockResolvedValue([{ id: "c", name: "Ana", _count: { appointments: 3 } }]);
  const result = await listCustomers("shop", { page: 1, limit: 25, q: "Ana" });
  expect(result.items[0]).toMatchObject({ id: "c", completedVisits: 3 });
  expect(result.hasMore).toBe(true);
  expect(db.customer.findMany.mock.calls[0][0]).toMatchObject({ skip: 0, take: 25 });
  expect(db.appointment.findMany).not.toHaveBeenCalled();
});
it("pagina el historial y calcula el importe en céntimos", async () => {
  db.customer.findFirst.mockResolvedValue({ id: "c" });
  db.appointment.count.mockResolvedValue(1);
  db.appointment.findMany.mockResolvedValue([{ id: "a", ticket: { total: 1234 }, priceFinal: 10 }]);
  const result = await customerHistory("shop", "c", { page: 1, limit: 25, q: "" });
  expect(result?.items[0]).toMatchObject({ id: "a", totalCents: 1234 });
  expect(result?.hasMore).toBe(false);
});

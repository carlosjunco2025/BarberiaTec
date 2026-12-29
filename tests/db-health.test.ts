import { expect, it, vi } from "vitest";
const db = vi.hoisted(() => ({ $transaction: vi.fn() }));
vi.mock("@/lib/prisma", () => ({ prisma: db }));
import { checkDatabase } from "../src/server/db-health";

it("informa fallo si la base no responde", async () => {
  db.$transaction.mockRejectedValueOnce(Error("unavailable"));
  expect(await checkDatabase()).toBe(false);
});
it("informa disponibilidad si el esquema está listo", async () => {
  const tx = { $executeRaw: vi.fn(), $queryRaw: vi.fn().mockResolvedValue([{ ok: true }]) };
  db.$transaction.mockImplementationOnce((fn) => fn(tx));
  expect(await checkDatabase()).toBe(true);
  expect(tx.$executeRaw).toHaveBeenCalledTimes(1);
});

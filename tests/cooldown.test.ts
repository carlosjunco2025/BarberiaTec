import { describe, expect, it, vi } from "vitest";
import { createCooldown } from "../src/server/cooldown";

describe("cooldown por barbería", () => {
  it("comparte ejecuciones y vuelve a ejecutar tras el plazo", async () => {
    let time = 0;
    const run = vi.fn(async () => {});
    const check = createCooldown(run, 15000, () => time);
    await Promise.all([check("a"), check("a"), check("b")]);
    expect(run).toHaveBeenCalledTimes(2);
    time = 15000;
    await check("a");
    expect(run).toHaveBeenCalledTimes(3);
  });
  it("permite reintentar después de un fallo", async () => {
    const run = vi.fn().mockRejectedValueOnce(Error("fallo")).mockResolvedValue(undefined);
    const check = createCooldown(run, 15000);
    await expect(check("a")).rejects.toThrow("fallo");
    await check("a");
    expect(run).toHaveBeenCalledTimes(2);
  });
});

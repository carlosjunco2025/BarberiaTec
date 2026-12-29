import { describe, expect, it, vi } from "vitest";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { retryBackup, writeSnapshot } from "../scripts/backup-stream.mjs";

describe("respaldo por lotes", () => {
  it("reintenta con espera creciente y propaga el último error", async () => {
    const run = vi.fn().mockRejectedValue(Error("fallo"));
    const wait = vi.fn().mockResolvedValue(undefined);
    await expect(retryBackup(run, { wait, log: vi.fn() })).rejects.toThrow("fallo");
    expect(run).toHaveBeenCalledTimes(3);
    expect(wait.mock.calls).toEqual([[2000], [4000]]);
  });
  it("genera el formato compatible en varias páginas", async () => {
    const dir = await mkdtemp(join(tmpdir(), "trimly-test-"));
    try {
      const rows = Array.from({ length: 501 }, (_, i) => ({ id: String(i) }));
      const findMany = vi.fn(async ({ skip, take }) => rows.slice(skip, skip + take));
      const db = { $transaction: async (fn) => fn({ barbershop: { findMany } }) };
      const key = randomBytes(32), iv = randomBytes(12), header = Buffer.from("BT01");
      const cipher = createCipheriv("aes-256-gcm", key, iv);
      cipher.setAAD(header);
      const file = join(dir, "test.btbackup");
      expect(await writeSnapshot({ db, tables: ["barbershop"], stamp: "test", file,
        cipher, key, header, iv, legacySubscription: false })).toEqual([501]);
      const bytes = await readFile(file);
      const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(4, 16));
      decipher.setAAD(header);
      decipher.setAuthTag(bytes.subarray(16, 32));
      const data = JSON.parse(gunzipSync(Buffer.concat([decipher.update(bytes.subarray(32)), decipher.final()])));
      expect(data.rows[0]).toEqual(rows);
      expect(findMany).toHaveBeenCalledTimes(3);
    } finally { await rm(dir, { recursive: true, force: true }); }
  });
});

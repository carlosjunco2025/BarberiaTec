import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { assetStore, portableAssetRow, readAssetBytes } from "../src/server/site-asset-store.mjs";

// Esta prueba crea y elimina únicamente objetos con un prefijo aleatorio propio.
const endpoint = new URL(process.env.SITE_ASSET_S3_ENDPOINT || "http://invalid");
if (!["127.0.0.1", "localhost", "[::1]"].includes(endpoint.hostname) ||
    !["http:", "https:"].includes(endpoint.protocol) || !process.env.SITE_ASSET_S3_BUCKET) {
  throw Error("Configura un almacén S3 compatible local y un bucket de prueba.");
}
const store = assetStore("s3");
const prefix = "trimly-integration-" + randomUUID();
const keys = [prefix + "/a.webp", prefix + "/b.webp"];
const samples = [Buffer.from("imagen de prueba A"), Buffer.from("imagen de prueba B")];
try {
  for (let i = 0; i < keys.length; i++) {
    await store.put(keys[i], samples[i]);
    assert.deepEqual(await store.get(keys[i]), samples[i]);
    const row = { id: String(i), webp: "", storageProvider: "s3", storageKey: keys[i], encodedBytes: samples[i].length };
    const portable = await portableAssetRow(row);
    assert.equal(portable.storageProvider, "database");
    assert.equal(portable.storageKey, null);
    assert.deepEqual(await readAssetBytes(portable), samples[i]);
  }
  await store.remove(keys[0]);
  await assert.rejects(() => store.get(keys[0]));
  assert.deepEqual(await store.get(keys[1]), samples[1]);
} finally {
  const cleanup = await Promise.allSettled(keys.map((key) => store.remove(key)));
  const failure = cleanup.find((result) => result.status === "rejected");
  if (failure) throw failure.reason;
}
console.log("Almacenamiento S3 local verificado: escritura, lectura, respaldo portátil y limpieza.");

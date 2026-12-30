import { describe, expect, it } from "vitest";
import { createS3AssetStore, portableAssetRow, readAssetBytes } from "../src/server/site-asset-store.mjs";

describe("almacenamiento de diseño", () => {
  it("envía, lee y elimina objetos mediante el adaptador", async () => {
    const objects = new Map();
    const client = { async send(command) {
      const { Key, Body } = command.input;
      if (command.constructor.name === "PutObjectCommand") objects.set(Key, Buffer.from(Body));
      if (command.constructor.name === "GetObjectCommand")
        return { Body: { transformToByteArray: async () => objects.get(Key) } };
      if (command.constructor.name === "DeleteObjectCommand") objects.delete(Key);
      return {};
    } };
    const store = createS3AssetStore(client, "test");
    await store.put("shop/photo.webp", Buffer.from("foto"));
    expect((await store.get("shop/photo.webp")).toString()).toBe("foto");
    await store.remove("shop/photo.webp");
    expect(objects.size).toBe(0);
  });

  it("incorpora objetos externos al respaldo portátil", async () => {
    const row = { id: "a", webp: "", storageProvider: "s3", storageKey: "shop/a.webp", encodedBytes: 4 };
    const resolve = () => ({ get: async () => Buffer.from("foto") });
    const portable = await portableAssetRow(row, resolve);
    expect(portable).toEqual({ ...row, webp: "Zm90bw==", storageProvider: "database", storageKey: null, encodedBytes: null });
    expect((await readAssetBytes(portable)).toString()).toBe("foto");
    expect(row.storageProvider).toBe("s3");
  });
});

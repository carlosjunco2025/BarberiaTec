let sdkPromise;
const sdk = () => sdkPromise ??= import("@aws-sdk/client-s3");

// El adaptador recibe un cliente para poder probar las operaciones sin un servicio externo.
export function createS3AssetStore(client, bucket) {
  return {
    async put(key, bytes) {
      const { PutObjectCommand } = await sdk();
      await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: bytes, ContentType: "image/webp" }));
    },
    async get(key) {
      const { GetObjectCommand } = await sdk();
      const result = await client.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
      if (!result.Body) throw Error("Objeto de imagen vacío");
      return Buffer.from(await result.Body.transformToByteArray());
    },
    async remove(key) {
      const { DeleteObjectCommand } = await sdk();
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    },
  };
}

let s3Store;
export function assetStore(provider) {
  if (provider !== "s3") throw Error("Proveedor de imágenes desconocido");
  if (!s3Store) {
    const bucket = process.env.SITE_ASSET_S3_BUCKET;
    if (!bucket) throw Error("Falta el nombre del almacén de imágenes");
    const options = {
      region: process.env.SITE_ASSET_S3_REGION || "us-east-1",
      ...(process.env.SITE_ASSET_S3_ENDPOINT ? { endpoint: process.env.SITE_ASSET_S3_ENDPOINT } : {}),
      forcePathStyle: true,
    };
    let clientPromise;
    const client = { async send(command) {
      clientPromise ??= sdk().then(({ S3Client }) => new S3Client(options));
      return (await clientPromise).send(command);
    } };
    s3Store = createS3AssetStore(client, bucket);
  }
  return s3Store;
}

export function activeAssetProvider() {
  const provider = process.env.SITE_ASSET_PROVIDER || "database";
  if (provider !== "database" && provider !== "s3") throw Error("Proveedor de imágenes desconocido");
  return provider;
}

export async function readAssetBytes(asset, resolveStore = assetStore) {
  if (asset.storageProvider === "database") return Buffer.from(asset.webp, "base64");
  if (!asset.storageKey) throw Error("Falta la referencia de imagen");
  return resolveStore(asset.storageProvider).get(asset.storageKey);
}

export async function portableAssetRow(row, resolveStore = assetStore) {
  if (!row.storageProvider || row.storageProvider === "database") return row;
  const bytes = await readAssetBytes(row, resolveStore);
  return { ...row, webp: bytes.toString("base64"), storageProvider: "database", storageKey: null, encodedBytes: null };
}

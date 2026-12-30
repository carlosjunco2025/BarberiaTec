export type AssetProvider = "database" | "s3";
export type AssetStore = {
  put(key: string, bytes: Uint8Array): Promise<void>;
  get(key: string): Promise<Buffer>;
  remove(key: string): Promise<void>;
};
export function createS3AssetStore(client: { send(command: never): Promise<unknown> }, bucket: string): AssetStore;
export function assetStore(provider: string): AssetStore;
export function activeAssetProvider(): AssetProvider;
export function readAssetBytes(asset: { webp: string; storageProvider: string; storageKey: string | null },
  resolveStore?: (provider: string) => AssetStore): Promise<Buffer>;
export function portableAssetRow<T extends { webp: string; storageProvider?: string; storageKey?: string | null }>(
  row: T, resolveStore?: (provider: string) => AssetStore,
): Promise<T & { webp: string; storageProvider?: string; storageKey?: string | null; encodedBytes?: number | null }>;

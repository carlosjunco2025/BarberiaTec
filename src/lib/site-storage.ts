export const SITE_STORAGE_LIMIT = 64 * 1024 * 1024;
export const SITE_STORAGE_WARNING = Math.ceil(SITE_STORAGE_LIMIT * 0.8);

export function siteStorageLevel(bytes: number): "normal" | "near" | "limit" {
  if (bytes >= SITE_STORAGE_LIMIT) return "limit";
  if (bytes >= SITE_STORAGE_WARNING) return "near";
  return "normal";
}

export function formatSiteStorage(bytes: number) {
  return (bytes / 1048576).toFixed(2) + " MiB";
}

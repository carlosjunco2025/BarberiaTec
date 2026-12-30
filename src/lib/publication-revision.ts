export function publicationRevision(value: unknown): number | null {
  if (!value || typeof value !== "object" || !("revision" in value)) return null;
  const revision = value.revision;
  return typeof revision === "number" &&
    Number.isSafeInteger(revision) &&
    revision >= 0
    ? revision
    : null;
}

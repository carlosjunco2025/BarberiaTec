import { inspectPhoto } from "./photo-format";
export async function resize(file: File, logo: boolean, studio = false) {
  if (
    file.size > (studio ? 24 : 12) * 1024 * 1024 ||
    !["image/jpeg", "image/png", "image/webp"].includes(file.type)
  )
    throw Error(
      `Elige una imagen JPG, PNG o WebP de hasta ${studio ? 24 : 12} MB.`,
    );
  const type: Record<string, string> = {
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    png: "image/png",
    webp: "image/webp",
  };
  if (type[file.name.split(".").pop()?.toLowerCase() ?? ""] !== file.type)
    throw Error("La extensión no coincide con el tipo de foto.");
  const { w, h } = inspectPhoto(
    new Uint8Array(await file.arrayBuffer()),
    file.type,
    studio ? 50_000_000 : 32_000_000,
  );
  const edge = logo ? 512 : 1800;
  const bitmap = await createImageBitmap(
    file,
    Math.max(w, h) > edge
      ? {
          ...(w >= h ? { resizeWidth: edge } : { resizeHeight: edge }),
          resizeQuality: "high",
        }
      : {},
  );
  const scale = Math.min(
    1,
    (logo ? 512 : 1800) / Math.max(bitmap.width, bitmap.height),
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw Error("No se pudo procesar la foto");
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const q of [0.88, 0.74, 0.56, 0.38]) {
    const result = canvas.toDataURL("image/webp", q);
    if (
      result.startsWith("data:image/webp;base64,") &&
      result.length < 900000 &&
      result.startsWith("data:image/webp")
    )
      return result;
  }
  throw Error("La foto es demasiado grande. Elige una de menor resolución.");
}

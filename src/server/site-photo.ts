import sharp from "sharp";
import { inspectPhoto } from "../lib/photo-format";
export async function cleanPhoto(uri: string, logo = false) {
  const prefix = "data:image/webp;base64,";
  if (!uri.startsWith(prefix) || uri.length > 900000) throw Error("Formato");
  const encoded = uri.slice(prefix.length);
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.toString("base64") !== encoded) throw Error("Codificación");
  inspectPhoto(bytes, "image/webp", 6000000);
  const image = sharp(bytes, { limitInputPixels: 6000000, failOn: "warning" });
  const meta = await image.metadata();
  if (
    meta.format !== "webp" ||
    (meta.pages ?? 1) !== 1 ||
    !meta.width ||
    !meta.height ||
    Math.max(meta.width, meta.height) > 1920
  )
    throw Error("Dimensiones");
  const edge = logo ? 512 : 1800;
  const output = await image
    .rotate()
    .resize({
      width: edge,
      height: edge,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 85 })
    .timeout({ seconds: 5 })
    .toBuffer();
  if (output.length > 900000) throw Error("Tamaño");
  return output;
}

import { it, expect } from "vitest";
import sharp from "sharp";
import { inspectPhoto } from "../src/lib/photo-format";
import { cleanPhoto } from "../src/server/site-photo";
import { luminance, siteAccent } from "../src/lib/site-color";
import { layoutFor, sectionKeys, themes } from "../src/lib/site";
const original = () =>
  sharp({
    create: { width: 720, height: 360, channels: 3, background: "#123456" },
  });
it("acepta fotos JPG, PNG y WebP por contenido y rechaza discrepancias", async () => {
  for (const type of ["jpeg", "png", "webp"] as const) {
    const raw = await original().toFormat(type).toBuffer();
    expect(inspectPhoto(raw, "image/" + type)).toEqual({ w: 720, h: 360 });
    expect(() =>
      inspectPhoto(raw, type === "png" ? "image/jpeg" : "image/png"),
    ).toThrow();
    expect(() => inspectPhoto(raw, "image/" + type, 100)).toThrow();
    expect(() => inspectPhoto(raw.subarray(0, 20), "image/" + type)).toThrow();
  }
});
it("recodifica el logo sin metadatos y rechaza entradas incorrectas", async () => {
  const prefix = "data:image/webp;base64,";
  const raw = await original().withMetadata().webp().toBuffer();
  const meta = await sharp(
    await cleanPhoto(prefix + raw.toString("base64"), true),
  ).metadata();
  expect(meta.width).toBe(512);
  expect(meta.exif).toBeUndefined();
  expect(meta.format).toBe("webp");
  for (const other of [
    await original().png().toBuffer(),
    Buffer.from("archivo inválido"),
    raw.subarray(0, raw.length - 1),
  ])
    await expect(
      cleanPhoto(prefix + other.toString("base64")),
    ).rejects.toThrow();
});
it("conserva las 13 secciones con nueve órdenes distintos", () => {
  const orders = (Object.keys(themes) as (keyof typeof themes)[]).map(
    layoutFor,
  );
  for (const row of orders)
    expect([...row].sort()).toEqual([...sectionKeys].sort());
  expect(new Set(orders.map((v) => v.join())).size).toBe(9);
});
it("ajusta colores extremos al fondo de cada plantilla", () => {
  for (const color of ["#000000", "#ffffff", "#ffff00", "#225599", "#cd0404"]) {
    expect(luminance(siteAccent(color, true))).toBeLessThanOrEqual(0.12);
    expect(luminance(siteAccent(color, false))).toBeGreaterThanOrEqual(0.44);
  }
});

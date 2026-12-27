// Comprobación previa a la decodificación. El servidor vuelve a decodificar y codificar.
export function inspectPhoto(
  bytes: Uint8Array,
  mime: string,
  maxPixels = 32_000_000,
) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const invalid = () => {
    throw new Error("Archivo no válido. Elige una foto fija JPG, PNG o WebP.");
  };
  const tag = (i: number, n = 4) =>
    String.fromCharCode(...bytes.subarray(i, i + n));
  const size = (w: number, h: number) => {
    if (!w || !h || Math.max(w, h) > 10000 || w * h > maxPixels)
      throw Error("La resolución de la foto es demasiado grande.");
    return { w, h };
  };
  const n = bytes.length;
  if (n < 24) return invalid();
  if (
    mime === "image/png" &&
    v.getUint32(0) === 0x89504e47 &&
    v.getUint32(4) === 0x0d0a1a0a &&
    tag(12) === "IHDR"
  ) {
    for (let i = 8; i + 12 <= n;) {
      const type = tag(i + 4),
        len = v.getUint32(i);
      if (type === "acTL") return invalid();
      i += 12 + len;
      if (type === "IEND" && i === n && len === 0)
        return size(v.getUint32(16), v.getUint32(20));
    }
  }
  if (
    mime === "image/jpeg" &&
    v.getUint16(0) === 0xffd8 &&
    v.getUint16(n - 2) === 0xffd9
  ) {
    for (let i = 2; i + 9 < n && bytes[i] === 255;) {
      if (bytes[i + 1] === 255) {
        i++;
        continue;
      }
      const len = v.getUint16(i + 2);
      if (len < 2 || i + 2 + len > n) return invalid();
      if ([192, 193, 194].includes(bytes[i + 1]))
        return size(v.getUint16(i + 7), v.getUint16(i + 5));
      if (bytes[i + 1] === 218) break;
      i += len + 2;
    }
  }
  if (
    mime === "image/webp" &&
    tag(0) === "RIFF" &&
    tag(8) === "WEBP" &&
    v.getUint32(4, true) === n - 8
  ) {
    let dimensions,
      frames = 0,
      i = 12;
    while (i + 8 <= n) {
      const type = tag(i),
        len = v.getUint32(i + 4, true),
        p = i + 8;
      i = p + len + (len % 2);
      if (i > n || type === "ANIM" || type === "ANMF") return invalid();
      if (type === "VP8X") {
        if (len !== 10 || bytes[p] & 2) return invalid();
        size(
          1 + (v.getUint32(p + 4, true) & 0xffffff),
          1 + (v.getUint32(p + 6, true) >>> 8),
        );
      }
      if (type === "VP8 " && len >= 10) {
        frames++;
        dimensions = size(
          v.getUint16(p + 6, true) & 16383,
          v.getUint16(p + 8, true) & 16383,
        );
      }
      if (type === "VP8L" && len >= 5) {
        frames++;
        const d = v.getUint32(p + 1, true);
        dimensions = size(1 + (d & 16383), 1 + ((d >>> 14) & 16383));
      }
    }
    if (frames === 1 && i === n && dimensions) return dimensions;
  }
  return invalid();
}

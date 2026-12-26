export function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
// Keep accent text legible on the pale paper and the raised dark surfaces.
export function siteAccent(hex: string, light: boolean) {
  if (!/^#[a-f\d]{6}$/i.test(hex)) return light ? "#31543f" : "#e2c18b";
  for (let i = 0; i <= 100; i++) {
    const candidate =
      "#" +
      [1, 3, 5]
        .map((p) =>
          Math.round(
            parseInt(hex.slice(p, p + 2), 16) * (1 - i / 100) +
              ((light ? 0 : 255) * i) / 100,
          )
            .toString(16)
            .padStart(2, "0"),
        )
        .join("");
    if (light ? luminance(candidate) <= 0.12 : luminance(candidate) >= 0.44)
      return candidate;
  }
  return light ? "#142c24" : "#ffffff";
}

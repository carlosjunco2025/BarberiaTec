import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "BarberiaTec · Gestión de barberías",
    short_name: "BarberiaTec",
    id: "/",
    start_url: "/admin",
    scope: "/",
    display: "standalone",
    lang: "es-PE",
    background_color: "#080e18",
    theme_color: "#101b2b",
    icons: [192, 512].map((n) => ({
      src: "/bt-" + n + ".png",
      sizes: n + "x" + n,
      type: "image/png",
      purpose: "any",
    })),
  };
}

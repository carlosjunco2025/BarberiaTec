import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Trimly · Gestión de barberías",
    short_name: "Trimly",
    id: "/",
    start_url: "/admin",
    shortcuts: [
      { name: "Primeros pasos", url: "/admin/inicio" },
      { name: "Mi cuenta", url: "/cuenta" },
    ],
    scope: "/",
    display: "standalone",
    lang: "es-PE",
    background_color: "#080e18",
    theme_color: "#101b2b",
    icons: [192, 512].map((n) => ({
      src: "/bt-" + n + ".png?v=25",
      sizes: n + "x" + n,
      type: "image/png",
      purpose: "any",
    })),
  };
}

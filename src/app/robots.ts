import type { MetadataRoute } from "next";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin",
        "/plataforma",
        "/suscripcion",
        "/cuenta",
        "/barbero/",
        "/recuperar",
        "/*/mi-cita/",
      ],
    },
  };
}

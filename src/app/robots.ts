import type { MetadataRoute } from "next";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  const url = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL;
  if (!url?.startsWith("https://"))
    return { rules: { userAgent: "*", disallow: "/" } };
  return {
    sitemap: url.replace(/\/$/, "") + "/sitemap.xml",
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/admin",
        "/plataforma",
        "/suscripcion",
        "/cuenta",
        "/barbero",
        "/login",
        "/vista-previa",
        "/muestra/",
        "/*/cola",
        "/*/mi-cita",
        "/recuperar",
        "/*/mi-cita/",
      ],
    },
  };
}

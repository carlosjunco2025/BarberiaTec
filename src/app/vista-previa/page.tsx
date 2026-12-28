import {MediaProvider} from "@/components/public/PublicImage";
import Link from "next/link";
import { context } from "../admin/common";
import { prisma } from "@/lib/prisma";
import { getSite, siteSchema } from "@/lib/site";
import { getPublicHours } from "@/lib/public-hours";
import { PublicChrome } from "@/components/public/PublicChrome";
import { ShopHome } from "@/components/public/ShopHome";
import "../[slug]/atelier.css";
import "@/components/public/collections.css";
export const metadata = {
  title: "Vista previa privada",
  robots: { index: false, follow: false },
};
export default async function Preview() {
  const { barbershopId } = await context(true);
  const shop = await prisma.barbershop.findUniqueOrThrow({
    where: { id: barbershopId },
    include: { site: true },
  });
  const site = shop.site?.draft
    ? siteSchema.parse(JSON.parse(shop.site.draft))
    : getSite(shop, shop.site?.published);
  const hours = await getPublicHours(shop.id);
  const { name, slug, phone, whatsapp } = shop;
  const {
    logoUrl,
    primaryColor,
    instagram,
    facebook,
    address,
    mapsUrl,
    theme,
  } = site;
  return (
    <>
      <div className="bg-[#113d39] text-center text-sm py-2 px-4 text-white">
        Vista previa privada · Los enlaces externos a esta portada llevan a la
        web publicada.{" "}
        <Link className="underline" href="/admin/diseno">
          Volver al editor
        </Link>
      </div>
      <PublicChrome
        shop={{
          slug,
          name,
          phone,
          whatsapp,
          logoUrl,
          primaryColor,
          instagram,
          facebook,
          address,
          mapsUrl,
          theme,
          font:site.font,motion:site.motion,whiteLabel:site.whiteLabel,showGallery:
            !site.hidden.includes("gallery") ||
            !site.hidden.includes("compare"),
          todayHours: hours.todayLabel,
          weeklyHours: hours.weekly,
        }}
      >
        <MediaProvider media={site.media}><ShopHome slug={slug} preview={site} /></MediaProvider>
      </PublicChrome>
    </>
  );
}

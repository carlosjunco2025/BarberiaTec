import { ShopHome } from "@/components/public/ShopHome";
import PublicationMaintenance from "@/components/public/PublicationMaintenance";
import { publicMaintenance } from "@/server/publication-mode";
export default async function Home({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const name = await publicMaintenance(slug);
  return name ? <PublicationMaintenance name={name} slug={slug} /> : <ShopHome slug={slug} />;
}

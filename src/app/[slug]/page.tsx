import { ShopHome } from "@/components/public/ShopHome";
export default async function Home({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <ShopHome slug={(await params).slug} />;
}

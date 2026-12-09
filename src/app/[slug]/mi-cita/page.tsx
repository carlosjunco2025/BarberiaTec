import { MiCitaSearch } from "@/components/public/MiCitaSearch";

export default async function MiCitaInicio({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <MiCitaSearch slug={slug} />;
}

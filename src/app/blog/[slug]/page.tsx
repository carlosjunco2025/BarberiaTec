import { prisma } from "@/lib/prisma";
import { Brand } from "@/components/platform/UI";
import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
type Props = { params: Promise<{ slug: string }> };
const story = cache(async (slug: string) => {
  const p = await prisma.story.findFirst({ where: { slug, published: true } });
  if (!p) notFound();
  return p;
});
export async function generateMetadata({ params }: Props) {
  const p = await story((await params).slug);
  return {
    title: p.title + " · BarberiaTec",
    description: p.summary,
    openGraph: {
      title: p.title,
      description: p.summary,
      type: "article" as const,
    },
  };
}
export default async function Page({ params }: Props) {
  const p = await story((await params).slug);
  return (
    <div className="bt">
      <header>
        <Brand />
        <Link href="/blog">Todas las guías</Link>
      </header>
      <main style={{ maxWidth: 760 }}>
        <span className="btOver">{p.kind} / Perú</span>
        <h1>{p.title}</h1>
        <h2>{p.summary}</h2>
        <p style={{ whiteSpace: "pre-wrap", fontSize: 18, margin: "30px 0" }}>
          {p.body}
        </p>
        <Link className="btButton" href="/?utm_source=blog#planes">
          Conocer los planes
        </Link>
      </main>
    </div>
  );
}

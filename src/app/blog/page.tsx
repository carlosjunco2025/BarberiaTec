import { prisma } from "@/lib/prisma";
import { Brand } from "@/components/platform/UI";
import Link from "next/link";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Software para barberías en Perú · Guías de BarberiaTec",
  description:
    "Aprende a organizar tu barbería en Perú con reservas online, agenda digital, caja y control de comisiones.",
};
export default async function Page() {
  const posts = await prisma.story.findMany({
    where: { published: true },
    orderBy: { updatedAt: "desc" },
    select: { title: true, slug: true, summary: true, kind: true },
  });
  return (
    <div className="bt">
      <header>
        <Brand />
        <Link href="/#planes">Ver planes ↗</Link>
      </header>
      <main>
        <span className="btOver">Recursos para barberías en Perú</span>
        <h1>Guías de gestión</h1>
        <div className="btGrid">
          {posts.map((p) => (
            <Link className="btCard" key={p.slug} href={"/blog/" + p.slug}>
              <small>{p.kind}</small>
              <h2>{p.title}</h2>
              <p>{p.summary}</p>
            </Link>
          ))}
        </div>
        <section className="btCard">
          <h2>¿Cómo empezar con una agenda digital para barberos?</h2>
          <p>
            Publica un corte, indica su duración y asigna el horario de cada
            barbero. Prueba una reserva en tu celular antes de imprimir el QR y
            compartirlo con clientes.
          </p>
          <h2>¿Cómo revisar el cierre de caja?</h2>
          <p>
            Separa los cobros por medio de pago. Compara la caja con los
            movimientos de tu billetera y revisa las comisiones por servicio y
            producto antes del cierre.
          </p>
          <Link href="/?utm_source=guias#demo" className="btButton">
            Probar la demo
          </Link>
        </section>
      </main>
    </div>
  );
}

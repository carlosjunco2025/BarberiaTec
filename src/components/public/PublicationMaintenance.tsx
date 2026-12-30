import Link from "next/link";

export default function PublicationMaintenance({ name, slug }: { name: string; slug: string }) {
  const base = "/" + encodeURIComponent(slug);
  return (
    <main className="public-container py-16" role="status">
      <h1>{name} está en mantenimiento</h1>
      <p>Las nuevas reservas en línea están pausadas temporalmente.</p>
      <p>Puedes consultar una cita existente o contactar con la barbería.</p>
      <div className="flex flex-wrap gap-4">
        <Link href={base + "/mi-cita"}>Consultar mi cita</Link>
        <Link href={base + "/contacto"}>Contactar</Link>
      </div>
    </main>
  );
}

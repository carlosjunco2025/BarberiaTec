import Link from "next/link";
import { Clock3, MessageCircle, Search } from "lucide-react";

export default function PublicationMaintenance({ name, slug }: { name: string; slug: string }) {
  const base = "/" + encodeURIComponent(slug);
  return (
    <section className="public-maintenance" aria-labelledby="maintenance-title">
      <div className="public-maintenance-card">
        <div className="public-maintenance-status">
          <Clock3 size={18} aria-hidden /> Mantenimiento temporal
        </div>
        <h1 id="maintenance-title">{name} está en mantenimiento</h1>
        <p>Las nuevas reservas en línea están pausadas temporalmente.</p>
        <p>Puedes consultar una cita existente o contactar con la barbería.</p>
        <div className="public-maintenance-actions">
          <Link href={base + "/mi-cita"} className="public-maintenance-primary"><Search size={18} aria-hidden /> Consultar mi cita</Link>
          <Link href={base + "/contacto"} className="public-maintenance-secondary"><MessageCircle size={18} aria-hidden /> Contactar</Link>
        </div>
      </div>
    </section>
  );
}
